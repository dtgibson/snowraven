// Types for gen-demo-data.mjs, so the frontend guards
// (frontend/src/lib/hotspotReportsDemoData.test.ts and
// frontend/src/lib/taxonomySlashSpuhDemoData.test.ts) import the generator's
// pure core with types.

export interface DemoLocation {
  readonly name: string
  readonly locId: string
  readonly lat: number
  readonly lng: number
  readonly county: string
  readonly state: string
  readonly coastal: boolean
}

/** The ten public hotspots the demo birder visits. */
export const LOCS: readonly DemoLocation[]
/** The location whose checklists carry the weather blocks. */
export const FRAMED_LOCATION_ID: string
export const FRAMED_LOCATION: DemoLocation
/** The post-pass gives every this-many-th checklist at the framed location a block. */
export const WEATHER_BLOCK_EVERY: number

/** One made-up slash or spuh report the post-pass adds (spuh-and-slash-reports, D-08). */
export interface DemoSlashSpuhRow {
  readonly name: string
  readonly sci: string
  readonly tax: number
  readonly count: string
  /** A species the chosen checklist already holds. */
  readonly near: string
  /** Which such checklist at SLASH_SPUH_LOCATION, in date order. */
  readonly pick: number
}

/** The one location every slash and spuh report is placed at. */
export const SLASH_SPUH_LOCATION: string
export const SLASH_SPUH_ROWS: readonly DemoSlashSpuhRow[]

/** Region code -> the demo location ids in it, sorted. */
export function demoHotspotIdsByRegion(): Record<string, string[]>

export interface DemoDataOptions {
  /** Append weather blocks at the framed location. Default true. */
  weather?: boolean
  /** Default FRAMED_LOCATION_ID. */
  framedLocationId?: string
  /** Add the SLASH_SPUH_ROWS reports. Default true; false gives the dataset
   *  as it was before they existed, byte for byte. */
  slashSpuh?: boolean
}

export interface DemoData {
  ebirdCsv: string
  mlCsv: string
  summary: {
    ebirdRows: number
    /** Species only: slash and spuh names are not counted. */
    species: number
    slashSpuhReports: number
    checklists: number
    mlRows: number
    weatherBlocks: number
    framedLocation: string
  }
}

export function buildDemoData(options?: DemoDataOptions): DemoData
