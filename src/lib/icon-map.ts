/**
 * icon-map.ts — adapter layer mapping IconName strings to React components.
 *
 * This file is the ONLY place in the codebase that imports lucide-react
 * icons for tool rendering. The domain layer (engine/) never touches React.
 *
 * To add a new icon, import it from lucide-react below and add it to ICON_MAP.
 */
import { ArrowLeftRight, AudioLines, AudioWaveform, Braces, ChevronsDownUp, Clapperboard, Columns2, FileCode, FileSpreadsheet, FileJson, FileSearch, FileText, Fingerprint, Gauge, GitBranch, GitCompare, Hash, Image, ImagePlay, Images, Layers, List, ListMusic, Merge, Minimize2, Music, Play, Scaling, Scissors, VolumeX } from 'lucide-react'
import type { IconName } from '../engine/registry'

export const ICON_MAP: Record<IconName, React.ComponentType<{ className?: string }>> = {
  'arrow-left-right': ArrowLeftRight,
  braces: Braces,
  'file-code': FileCode,
  'file-spreadsheet': FileSpreadsheet,
  'file-json': FileJson,
  'file-text': FileText,
  fingerprint: Fingerprint,
  'git-branch': GitBranch,
  'git-compare': GitCompare,
  hash: Hash,
  layers: Layers,
  'minimize-2': Minimize2,
  play: Play,
  list: List,
  scissors: Scissors,
  merge: Merge,
  music: Music,
  clapperboard: Clapperboard,
  'volume-x': VolumeX,
  image: Image,
  scaling: Scaling,
  'image-play': ImagePlay,
  'list-music': ListMusic,
  gauge: Gauge,
  'chevrons-down-up': ChevronsDownUp,
  'file-search': FileSearch,
  'columns-2': Columns2,
  images: Images,
  waveform: AudioWaveform,
}
