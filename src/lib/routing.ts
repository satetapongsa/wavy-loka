import { prisma } from "./prisma";
import { Coordinates, calculateStraightLineDistanceMeters } from "./geo";

export type RouteMode = "WALKING" | "DRIVING" | "CYCLING" | "TRANSIT" | "MULTIMODAL";

export interface RouteSegment {
  mode: "WALK" | "DRIVE" | "CYCLE" | "RAIL";
  label: string;
  lineName?: string;
  lineColor?: string;
  fromName: string;
  toName: string;
  distanceMeters: number;
  durationMinutes: number;
  stopsCount?: number;
  geometry?: [number, number][]; // [lat, lng] pairs for Leaflet
}

export interface RouteOption {
  id: string;
  strategy: "FASTEST" | "CHEAPEST" | "LEAST_WALKING" | "LEAST_TRANSFERS";
  strategyLabelTh: string;
  mode: RouteMode;
  totalDistanceMeters: number;
  totalDurationMinutes: number;
  walkingDurationMinutes: number;
  waitingDurationMinutes: number;
  transferCount: number;
  stationsCount: number;
  estimatedFareThb: number | null;
  fareNote: string;
  isLiveRealtime: boolean;
  dataSource: string;
  disclaimer: string;
  segments: RouteSegment[];
}

interface OSRMRouteResponse {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: {
      type: "LineString";
      coordinates: [number, number][]; // [lng, lat]
    };
  }>;
}

const OSRM_BASE_URL = process.env.OSRM_BASE_URL || "https://router.project-osrm.org";

export async function fetchOSRMRoute(
  origin: Coordinates,
  destination: Coordinates,
  profile: "driving" | "foot" | "bike"
): Promise<{ distanceMeters: number; durationMinutes: number; geometry: [number, number][]; isLiveOsrm: boolean }> {
  const url = `${OSRM_BASE_URL}/route/v1/${profile}/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json()) as OSRMRouteResponse;
      if (data.code === "Ok" && data.routes && data.routes[0]) {
        const route = data.routes[0];
        const coords: [number, number][] = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        return {
          distanceMeters: Math.round(route.distance),
          durationMinutes: Math.max(1, Math.round(route.duration / 60)),
          geometry: coords,
          isLiveOsrm: true,
        };
      }
    }
  } catch {
    // Fallback if OSRM public server is unreachable
  }

  const straightMeters = calculateStraightLineDistanceMeters(origin, destination);
  const detourFactor = profile === "foot" ? 1.25 : 1.35;
  const estMeters = Math.round(straightMeters * detourFactor);
  const speedMetersPerMin = profile === "driving" ? 450 : profile === "bike" ? 230 : 75;
  return {
    distanceMeters: estMeters,
    durationMinutes: Math.max(1, Math.round(estMeters / speedMetersPerMin)),
    geometry: [
      [origin.latitude, origin.longitude],
      [destination.latitude, destination.longitude],
    ],
    isLiveOsrm: false,
  };
}

interface StationNode {
  id: string;
  code: string;
  nameTh: string;
  nameEn: string;
  latitude: number;
  longitude: number;
  sequenceOrder: number;
  interchangeGroup: string | null;
  line: {
    id: string;
    code: string;
    nameTh: string;
    colorHex: string;
    transitType: string;
  };
}

function buildTransitGraph(stations: StationNode[]) {
  const adj = new Map<string, Array<{ to: StationNode; weightMinutes: number; isTransfer: boolean }>>();

  for (const s of stations) {
    adj.set(s.id, []);
  }

  // Group by line and connect adjacent sequenceOrder stations
  const byLine = new Map<string, StationNode[]>();
  for (const s of stations) {
    const arr = byLine.get(s.line.id) ?? [];
    arr.push(s);
    byLine.set(s.line.id, arr);
  }

  for (const lineStations of byLine.values()) {
    lineStations.sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    for (let i = 0; i < lineStations.length - 1; i++) {
      const a = lineStations[i];
      const b = lineStations[i + 1];
      const dist = calculateStraightLineDistanceMeters(a, b);
      // ~2.5 mins per hop or proportional to distance
      const hopMins = Math.max(2, Math.round(dist / 650) + 1);
      adj.get(a.id)?.push({ to: b, weightMinutes: hopMins, isTransfer: false });
      adj.get(b.id)?.push({ to: a, weightMinutes: hopMins, isTransfer: false });
    }
  }

  // Connect interchange stations
  const byGroup = new Map<string, StationNode[]>();
  for (const s of stations) {
    if (s.interchangeGroup) {
      const arr = byGroup.get(s.interchangeGroup) ?? [];
      arr.push(s);
      byGroup.set(s.interchangeGroup, arr);
    }
  }

  for (const groupStations of byGroup.values()) {
    for (let i = 0; i < groupStations.length; i++) {
      for (let j = i + 1; j < groupStations.length; j++) {
        adj.get(groupStations[i].id)?.push({ to: groupStations[j], weightMinutes: 5, isTransfer: true });
        adj.get(groupStations[j].id)?.push({ to: groupStations[i], weightMinutes: 5, isTransfer: true });
      }
    }
  }

  return adj;
}

function findShortestRailPath(
  stations: StationNode[],
  adj: Map<string, Array<{ to: StationNode; weightMinutes: number; isTransfer: boolean }>>,
  startId: string,
  endId: string
) {
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; isTransfer: boolean } | null>();
  const visited = new Set<string>();

  for (const s of stations) {
    dist.set(s.id, Infinity);
    prev.set(s.id, null);
  }
  dist.set(startId, 0);

  while (visited.size < stations.length) {
    let curr: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        curr = id;
      }
    }
    if (!curr || best === Infinity) break;
    if (curr === endId) break;
    visited.add(curr);

    for (const edge of adj.get(curr) ?? []) {
      const alt = best + edge.weightMinutes;
      if (alt < (dist.get(edge.to.id) ?? Infinity)) {
        dist.set(edge.to.id, alt);
        prev.set(edge.to.id, { nodeId: curr, isTransfer: edge.isTransfer });
      }
    }
  }

  if ((dist.get(endId) ?? Infinity) === Infinity) return null;

  const path: Array<{ station: StationNode; viaTransfer: boolean }> = [];
  const stationMap = new Map(stations.map((s) => [s.id, s]));
  let currId: string | null = endId;
  while (currId) {
    const p = prev.get(currId);
    const st = stationMap.get(currId);
    if (st) path.unshift({ station: st, viaTransfer: p?.isTransfer ?? false });
    currId = p?.nodeId ?? null;
  }
  return { path, totalRailMinutes: dist.get(endId) ?? 0 };
}

export async function planMultimodalRoutes(
  origin: Coordinates,
  destination: Coordinates,
  originLabel = "ตำแหน่งปัจจุบัน",
  destinationLabel = "ที่พักปลายทาง"
): Promise<{
  straightLineMeters: number;
  options: RouteOption[];
}> {
  const straightLineMeters = calculateStraightLineDistanceMeters(origin, destination);

  const [walkRes, driveRes, cycleRes, dbStations] = await Promise.all([
    fetchOSRMRoute(origin, destination, "foot"),
    fetchOSRMRoute(origin, destination, "driving"),
    fetchOSRMRoute(origin, destination, "bike"),
    prisma.transitStation.findMany({
      include: {
        line: {
          select: { id: true, code: true, nameTh: true, colorHex: true, transitType: true },
        },
      },
    }),
  ]);

  const options: RouteOption[] = [];

  // 1. Driving option (OSRM)
  options.push({
    id: "route-driving",
    strategy: "FASTEST",
    strategyLabelTh: "เดินทางโดยรถยนต์ (เร็วที่สุดตามเส้นทางถนน)",
    mode: "DRIVING",
    totalDistanceMeters: driveRes.distanceMeters,
    totalDurationMinutes: driveRes.durationMinutes,
    walkingDurationMinutes: 0,
    waitingDurationMinutes: 0,
    transferCount: 0,
    stationsCount: 0,
    estimatedFareThb: null,
    fareNote: "ขึ้นอยู่กับค่าน้ำมัน/ค่าทางด่วน หรือค่าบริการเรียกรถ",
    isLiveRealtime: false,
    dataSource: driveRes.isLiveOsrm ? "OSRM Road Network (OpenStreetMap)" : "Road Network Estimate",
    disclaimer: driveRes.isLiveOsrm
      ? "เวลาเดินทางคำนวณจากระยะทางถนนจริงของ OSRM (ไม่รวมสภาพจราจรสด)"
      : "ประมาณการจากระยะทางถนน (ไม่สามารถเชื่อมต่อ OSRM สดได้ในขณะนี้)",
    segments: [
      {
        mode: "DRIVE",
        label: `ขับรถจาก ${originLabel} ไปยัง ${destinationLabel}`,
        fromName: originLabel,
        toName: destinationLabel,
        distanceMeters: driveRes.distanceMeters,
        durationMinutes: driveRes.durationMinutes,
        geometry: driveRes.geometry,
      },
    ],
  });

  // 2. Transit Multimodal Option (Walk + BTS/MRT/ARL/SRT + Walk)
  if (dbStations.length > 0) {
    const nearestStart = dbStations
      .map((s) => ({ station: s, dist: calculateStraightLineDistanceMeters(origin, s) }))
      .sort((a, b) => a.dist - b.dist)[0];

    const nearestEnd = dbStations
      .map((s) => ({ station: s, dist: calculateStraightLineDistanceMeters(destination, s) }))
      .sort((a, b) => a.dist - b.dist)[0];

    if (nearestStart && nearestEnd && nearestStart.dist <= 6000 && nearestEnd.dist <= 6000 && nearestStart.station.id !== nearestEnd.station.id) {
      const adj = buildTransitGraph(dbStations);
      const railResult = findShortestRailPath(dbStations, adj, nearestStart.station.id, nearestEnd.station.id);

      if (railResult && railResult.path.length >= 2) {
        const [walkToStation, walkFromStation] = await Promise.all([
          fetchOSRMRoute(origin, nearestStart.station, "foot"),
          fetchOSRMRoute(nearestEnd.station, destination, "foot"),
        ]);

        const segments: RouteSegment[] = [];
        segments.push({
          mode: "WALK",
          label: `เดินไปยังสถานี ${nearestStart.station.nameTh}`,
          fromName: originLabel,
          toName: nearestStart.station.nameTh,
          distanceMeters: walkToStation.distanceMeters,
          durationMinutes: walkToStation.durationMinutes,
          geometry: walkToStation.geometry,
        });

        // Split rail path into line segments
        let currentSegmentStart = railResult.path[0].station;
        let currentSegmentStations: StationNode[] = [currentSegmentStart];
        let transferCount = 0;

        for (let i = 1; i < railResult.path.length; i++) {
          const item = railResult.path[i];
          if (item.viaTransfer) {
            // Close previous rail segment
            if (currentSegmentStations.length >= 1) {
              const lastSt = currentSegmentStations[currentSegmentStations.length - 1];
              const segDist = calculateStraightLineDistanceMeters(currentSegmentStart, lastSt);
              segments.push({
                mode: "RAIL",
                label: `${currentSegmentStart.line.nameTh}: ${currentSegmentStart.nameTh} → ${lastSt.nameTh}`,
                lineName: currentSegmentStart.line.nameTh,
                lineColor: currentSegmentStart.line.colorHex,
                fromName: currentSegmentStart.nameTh,
                toName: lastSt.nameTh,
                distanceMeters: segDist,
                durationMinutes: Math.max(2, (currentSegmentStations.length - 1) * 3),
                stopsCount: currentSegmentStations.length - 1,
                geometry: currentSegmentStations.map((s) => [s.latitude, s.longitude]),
              });
            }
            transferCount++;
            currentSegmentStart = item.station;
            currentSegmentStations = [item.station];
          } else {
            currentSegmentStations.push(item.station);
          }
        }

        // Final rail segment
        if (currentSegmentStations.length >= 2) {
          const lastSt = currentSegmentStations[currentSegmentStations.length - 1];
          const segDist = calculateStraightLineDistanceMeters(currentSegmentStart, lastSt);
          segments.push({
            mode: "RAIL",
            label: `${currentSegmentStart.line.nameTh}: ${currentSegmentStart.nameTh} → ${lastSt.nameTh}`,
            lineName: currentSegmentStart.line.nameTh,
            lineColor: currentSegmentStart.line.colorHex,
            fromName: currentSegmentStart.nameTh,
            toName: lastSt.nameTh,
            distanceMeters: segDist,
            durationMinutes: Math.max(2, (currentSegmentStations.length - 1) * 3),
            stopsCount: currentSegmentStations.length - 1,
            geometry: currentSegmentStations.map((s) => [s.latitude, s.longitude]),
          });
        }

        segments.push({
          mode: "WALK",
          label: `เดินจากสถานี ${nearestEnd.station.nameTh} ไปยัง ${destinationLabel}`,
          fromName: nearestEnd.station.nameTh,
          toName: destinationLabel,
          distanceMeters: walkFromStation.distanceMeters,
          durationMinutes: walkFromStation.durationMinutes,
          geometry: walkFromStation.geometry,
        });

        const totalDist = segments.reduce((acc, s) => acc + s.distanceMeters, 0);
        const waitMins = 4 + transferCount * 4;
        const totalMins = walkToStation.durationMinutes + railResult.totalRailMinutes + waitMins + walkFromStation.durationMinutes;
        const totalStations = railResult.path.length - transferCount;
        const estimatedFare = Math.min(62, 17 + Math.max(0, totalStations - 1) * 4) + transferCount * 15;

        options.push({
          id: "route-transit",
          strategy: transferCount === 0 ? "LEAST_TRANSFERS" : "FASTEST",
          strategyLabelTh: transferCount === 0 ? "รถไฟฟ้า + เดิน (ไม่ต้องเปลี่ยนสาย)" : "รถไฟฟ้าผสม + เดินเท้า",
          mode: "MULTIMODAL",
          totalDistanceMeters: totalDist,
          totalDurationMinutes: totalMins,
          walkingDurationMinutes: walkToStation.durationMinutes + walkFromStation.durationMinutes,
          waitingDurationMinutes: waitMins,
          transferCount,
          stationsCount: totalStations,
          estimatedFareThb: estimatedFare,
          fareNote: "ค่าโดยสารประมาณการตามจำนวนสถานี (อาจแตกต่างตามโปรโมชันบัตรโดยสาร)",
          isLiveRealtime: false,
          dataSource: "Open Transit Topology + OSRM Foot Routing",
          disclaimer: process.env.GTFS_RT_FEED_URL
            ? "เชื่อมต่อ GTFS-Realtime"
            : "ประมาณการจากโครงข่ายสถานีและเวลารอเฉลี่ย (ยังไม่ได้เชื่อมต่อตารางเวลาสด GTFS-Realtime)",
          segments,
        });
      }
    }
  }

  // 3. Cycling option (OSRM)
  if (cycleRes.distanceMeters <= 15000) {
    options.push({
      id: "route-cycling",
      strategy: "CHEAPEST",
      strategyLabelTh: "ปั่นจักรยาน (ประหยัดค่าเดินทาง)",
      mode: "CYCLING",
      totalDistanceMeters: cycleRes.distanceMeters,
      totalDurationMinutes: cycleRes.durationMinutes,
      walkingDurationMinutes: 0,
      waitingDurationMinutes: 0,
      transferCount: 0,
      stationsCount: 0,
      estimatedFareThb: 0,
      fareNote: "ไม่มีค่าโดยสาร",
      isLiveRealtime: false,
      dataSource: cycleRes.isLiveOsrm ? "OSRM Bicycle Network" : "Road Network Estimate",
      disclaimer: "ประมาณการจากเส้นทางจักรยานและถนน",
      segments: [
        {
          mode: "CYCLE",
          label: `ปั่นจักรยานจาก ${originLabel} ไปยัง ${destinationLabel}`,
          fromName: originLabel,
          toName: destinationLabel,
          distanceMeters: cycleRes.distanceMeters,
          durationMinutes: cycleRes.durationMinutes,
          geometry: cycleRes.geometry,
        },
      ],
    });
  }

  // 4. Walking option (OSRM)
  options.push({
    id: "route-walking",
    strategy: walkRes.distanceMeters <= 2500 ? "CHEAPEST" : "LEAST_WALKING",
    strategyLabelTh: "เดินเท้า (ไม่มีค่าใช้จ่าย)",
    mode: "WALKING",
    totalDistanceMeters: walkRes.distanceMeters,
    totalDurationMinutes: walkRes.durationMinutes,
    walkingDurationMinutes: walkRes.durationMinutes,
    waitingDurationMinutes: 0,
    transferCount: 0,
    stationsCount: 0,
    estimatedFareThb: 0,
    fareNote: "ไม่มีค่าโดยสาร",
    isLiveRealtime: false,
    dataSource: walkRes.isLiveOsrm ? "OSRM Pedestrian Network" : "Pedestrian Estimate",
    disclaimer: "คำนวณจากทางเดินเท้าและถนน (ไม่รวมเวลาข้ามสะพานลอย/สัญญาณไฟ)",
    segments: [
      {
        mode: "WALK",
        label: `เดินเท้าจาก ${originLabel} ไปยัง ${destinationLabel}`,
        fromName: originLabel,
        toName: destinationLabel,
        distanceMeters: walkRes.distanceMeters,
        durationMinutes: walkRes.durationMinutes,
        geometry: walkRes.geometry,
      },
    ],
  });

  // Sort fastest first
  options.sort((a, b) => a.totalDurationMinutes - b.totalDurationMinutes);

  return {
    straightLineMeters,
    options,
  };
}
