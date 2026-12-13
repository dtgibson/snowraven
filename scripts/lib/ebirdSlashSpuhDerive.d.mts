// Types for ebirdSlashSpuhDerive.mjs, so the frontend generator suite
// (taxonomySlashSpuhGenerator.test.ts) imports the generator's pure core and
// its checker with types (spuh-and-slash-reports, schema 2.1).

import type { SnapshotBundle, TaxonLike } from './ebirdTaxonomyDerive.mjs'

/** The record, frontend/src/assets/ebird-slash-spuh.json (schema 1.1). */
export interface SlashSpuhAsset {
  v: number
  version: string
  generated: string
  /** [name, member, member, ...], in code-unit order of the name. */
  slashes: string[][]
  spuhs: string[]
  neither: string[]
}

export type Treatment = 'strip-qualifier' | 'spuh-part' | 'group-to-species'

export interface TreatmentRow {
  treatment: Treatment
  /** Why the row exists, in one sentence. */
  why: string
}

/** The snapshot fields the record is checked against. */
export type SlashSpuhSnapshot = Pick<SnapshotBundle, 'version' | 'generated' | 'byCom' | 'byCode' | 'reportAs'>

export interface SlashSpuhFloors { slashes: number; spuhs: number; neither: number }

export interface SlashSpuhOptions {
  treatments?: Readonly<Record<string, TreatmentRow>>
  floors?: SlashSpuhFloors
}

export type SlashSpuhPlan =
  | { violations: string[]; asset?: undefined; json?: undefined }
  | { violations: []; asset: SlashSpuhAsset; json: string }

export const SLASH_SPUH_ASSET_VERSION: 1
export const SLASH_MEMBERS_MAX: number
export const SLASHES_PER_SPECIES_MAX: number
export const RECORD_NAME_MAX: number
export const SLASH_SPUH_RAW_MAX_BYTES: number
export const SLASH_SPUH_GZIP_MAX_BYTES: number
export const MIN_SLASHES: number
export const MIN_SPUHS: number
export const NEITHER_MAX: number
export const SLASH_SPUH_FLOORS: Readonly<SlashSpuhFloors>
export const SLASH_TREATMENTS: Readonly<Record<string, Readonly<TreatmentRow>>>

export function countsBySnapshot(snapshot: Pick<SlashSpuhSnapshot, 'byCom' | 'reportAs'>): (code: string) => boolean
export function mergedViewName(name: string): string
export function fallbackShape(merged: string): 'slash' | 'spuh' | null
export function liveSlashSpuhViolations(
  taxonomy: readonly TaxonLike[],
  snapshot: SlashSpuhSnapshot,
  options?: SlashSpuhOptions,
): string[]
export function deriveSlashSpuh(
  taxonomy: readonly TaxonLike[],
  snapshot: SlashSpuhSnapshot,
  options: { version: string; generated: string; treatments?: Readonly<Record<string, TreatmentRow>> },
): SlashSpuhAsset
export function checkSlashSpuh(
  asset: unknown,
  snapshot: SlashSpuhSnapshot,
  options?: SlashSpuhOptions & { json?: string },
): string[]
export function slashSpuhSizeViolations(json: string): string[]
export function planSlashSpuh(
  taxonomy: readonly TaxonLike[],
  snapshot: SlashSpuhSnapshot,
  options?: SlashSpuhOptions,
): SlashSpuhPlan
