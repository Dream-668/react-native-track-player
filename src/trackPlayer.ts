import { Platform, AppRegistry, DeviceEventEmitter, NativeEventEmitter, NativeModules } from 'react-native'
// @ts-ignore
import * as resolveAssetSource from 'react-native/Libraries/Image/resolveAssetSource'
import {
  MetadataOptions,
  PlayerOptions,
  Event,
  Track,
  State,
  TrackMetadataBase,
  NowPlayingMetadata,
  RepeatMode,
} from './interfaces'

const { TrackPlayerModule: TrackPlayer } = NativeModules
const emitter = Platform.OS !== 'android' ? new NativeEventEmitter(TrackPlayer) : DeviceEventEmitter

let isSetupedPlayer = false

// MARK: - Helpers

function resolveImportedPath(path?: number | string) {
  if (!path) return undefined
  return resolveAssetSource(path) || path
}

// MARK: - General API

async function setupPlayer(options: PlayerOptions = {}): Promise<void> {
  isSetupedPlayer = true
  return TrackPlayer.setupPlayer(options || {})
}

function destroy() {
  isSetupedPlayer = false
  return TrackPlayer.destroy()
}

type ServiceHandler = () => Promise<void>
function registerPlaybackService(factory: () => ServiceHandler) {
  if (Platform.OS === 'android') {
    // Registers the headless task
    AppRegistry.registerHeadlessTask('TrackPlayer', factory)
  } else {
    // Initializes and runs the service in the next tick
    setImmediate(factory())
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function addEventListener(event: Event, listener: (data: any) => void) {
  return emitter.addListener(event, listener)
}

// MARK: - Queue API

async function add(tracks: Track | Track[], insertBeforeIndex?: number): Promise<void> {
  // Clone the array before modifying it
  if (Array.isArray(tracks)) {
    tracks = [...tracks]
  } else {
    tracks = [tracks]
  }

  if (tracks.length < 1) return

  for (let i = 0; i < tracks.length; i++) {
    // Clone the object before modifying it
    tracks[i] = { ...tracks[i] }

    // Resolve the URLs
    tracks[i].url = resolveImportedPath(tracks[i].url)
    tracks[i].artwork = resolveImportedPath(tracks[i].artwork)
  }

  // Note: we must be careful about passing nulls to non nullable parameters on Android.
  return TrackPlayer.add(tracks, insertBeforeIndex === undefined ? -1 : insertBeforeIndex)
}

async function remove(tracks: number | number[]): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  if (!Array.isArray(tracks)) {
    tracks = [tracks]
  }

  return TrackPlayer.remove(tracks)
}

async function removeUpcomingTracks(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.removeUpcomingTracks()
}

async function skip(trackIndex: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.skip(trackIndex)
}

async function skipToNext(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.skipToNext()
}

async function skipToPrevious(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.skipToPrevious()
}

// MARK: - Control Center / Notifications API

async function updateOptions(options: MetadataOptions = {}): Promise<void> {
  options = { ...options }

  // Resolve the asset for each icon
  options.icon = resolveImportedPath(options.icon)
  options.playIcon = resolveImportedPath(options.playIcon)
  options.pauseIcon = resolveImportedPath(options.pauseIcon)
  options.stopIcon = resolveImportedPath(options.stopIcon)
  options.previousIcon = resolveImportedPath(options.previousIcon)
  options.nextIcon = resolveImportedPath(options.nextIcon)
  options.rewindIcon = resolveImportedPath(options.rewindIcon)
  options.forwardIcon = resolveImportedPath(options.forwardIcon)

  return TrackPlayer.updateOptions(options)
}

async function updateMetadataForTrack(trackIndex: number, metadata: TrackMetadataBase): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  // Clone the object before modifying it
  metadata = Object.assign({}, metadata)

  // Resolve the artwork URL
  metadata.artwork = resolveImportedPath(metadata.artwork)

  return TrackPlayer.updateMetadataForTrack(trackIndex, metadata)
}

function clearNowPlayingMetadata(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.clearNowPlayingMetadata()
}

function updateNowPlayingMetadata(metadata: NowPlayingMetadata, playing: boolean): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  // Clone the object before modifying it
  metadata = Object.assign({}, metadata)

  // Resolve the artwork URL
  metadata.artwork = resolveImportedPath(metadata.artwork)

  // iOS 原生模块只接收 metadata 一个参数（Android 需要 metadata + playing）
  // 多传参数会触发 “updateNowPlayingMetadata was called with 2 arguments but expects 1”
  return Platform.OS === 'ios'
    ? TrackPlayer.updateNowPlayingMetadata(metadata)
    : TrackPlayer.updateNowPlayingMetadata(metadata, playing)
}

async function updateNowPlayingTitles(duration: number, title: string, artist: string, album: string): Promise<void> {
  return TrackPlayer.updateNowPlayingTitles(duration, title, artist, album)
}

// MARK: - Player API

async function reset(): Promise<void> {
  return TrackPlayer.reset()
}

async function play(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.play()
}

async function pause(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.pause()
}

async function stop(): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.stop()
}

async function seekTo(position: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.seekTo(position)
}

async function setVolume(level: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setVolume(level)
}

async function setRate(rate: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setRate(rate)
}

async function setPitch(pitch: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setPitch(pitch)
}

async function getPitch(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return TrackPlayer.getPitch()
}

async function setEqualizerBandLevel(levels: number[]): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setEqualizerBandLevel(levels)
}

async function getEqualizerBandLevel(): Promise<number[]> {
  if (!isSetupedPlayer) return Promise.resolve([])
  return TrackPlayer.getEqualizerBandLevel()
}

async function setEqualizerEnabled(enabled: boolean): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setEqualizerEnabled(enabled)
}

async function setCrossfadeDuration(seconds: number): Promise<void> {
  if (!isSetupedPlayer) return Promise.resolve()
  return TrackPlayer.setCrossfadeDuration(seconds)
}

async function getCrossfadeDuration(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return TrackPlayer.getCrossfadeDuration()
}

async function setRepeatMode(mode: RepeatMode): Promise<RepeatMode> {
  return TrackPlayer.setRepeatMode(mode)
}

// MARK: - Getters

async function getVolume(): Promise<number> {
  return TrackPlayer.getVolume()
}

async function getRate(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return TrackPlayer.getRate()
}

async function getTrack(trackIndex: number): Promise<Track | null> {
  if (!isSetupedPlayer) return Promise.resolve(null)
  return TrackPlayer.getTrack(trackIndex)
}

async function getQueue(): Promise<Track[]> {
  if (!isSetupedPlayer) return Promise.resolve([])
  return TrackPlayer.getQueue()
}

async function getCurrentTrack(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(-1)
  return TrackPlayer.getCurrentTrack()
}

// Android 原生返回毫秒，iOS 原生(AVFoundation)返回的就是秒。
// 原来这里对所有平台统一 /1000，导致 iOS 上 duration/position/buffered 全部变成真实值的 1‰，
// 表现为时长显示 0s、进度不走、seek 后立刻"播放完毕"。
function toSeconds(value: number): number {
  return Platform.OS === 'android' ? value / 1000 : value
}

async function getDuration(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return toSeconds(await TrackPlayer.getDuration())
}

async function getBufferedPosition(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return toSeconds(await TrackPlayer.getBufferedPosition())
}

async function getPosition(): Promise<number> {
  if (!isSetupedPlayer) return Promise.resolve(0)
  return toSeconds(await TrackPlayer.getPosition())
}

async function getState(): Promise<State> {
  if (!isSetupedPlayer) return Promise.resolve(State.None)
  return TrackPlayer.getState()
}

async function getRepeatMode(): Promise<RepeatMode> {
  if (!isSetupedPlayer) return Promise.resolve(RepeatMode.Off)
  return TrackPlayer.getRepeatMode()
}

async function isCached(url: string): Promise<boolean> {
  if (!isSetupedPlayer) return false
  return TrackPlayer.isCached(url)
}

async function getCacheSize(): Promise<number> {
  if (!isSetupedPlayer) return 0
  return TrackPlayer.getCacheSize()
}

async function clearCache(): Promise<void> {
  if (!isSetupedPlayer) return
  return TrackPlayer.clearCache()
}

async function getAudioSessionId(): Promise<number> {
  if (!isSetupedPlayer) return -1
  return TrackPlayer.getAudioSessionId()
}

export default {
  // MARK: - General API
  setupPlayer,
  destroy,
  registerPlaybackService,
  addEventListener,

  // MARK: - Queue API
  add,
  remove,
  removeUpcomingTracks,
  skip,
  skipToNext,
  skipToPrevious,

  // MARK: - Control Center / Notifications API
  updateOptions,
  updateMetadataForTrack,
  clearNowPlayingMetadata,
  updateNowPlayingMetadata,
  updateNowPlayingTitles,

  // MARK: - Player API
  reset,
  play,
  pause,
  stop,
  seekTo,
  setVolume,
  setRate,
  setPitch,
  setRepeatMode,
  setEqualizerBandLevel,
  setEqualizerEnabled,
  setCrossfadeDuration,

  // MARK: - Getters
  getVolume,
  getRate,
  getPitch,
  getTrack,
  getQueue,
  getCurrentTrack,
  getDuration,
  getBufferedPosition,
  getPosition,
  getState,
  getRepeatMode,
  getEqualizerBandLevel,
  getCrossfadeDuration,
  isCached,
  getCacheSize,
  clearCache,
  getAudioSessionId
}