import { useEffect, useMemo, useState } from 'react';
import { useSiteStore } from '@/stores/siteStore';
import { useSnackbar } from 'notistack';
import { DEFAULT_MUSIC_CONFIG, isValidPlaylistId } from '@/components/MusicPlayer/musicUtils';
import type { MusicPlayerConfig, MusicPlayMode, MusicTrack } from '@/types';

export type MusicTab = 'basic' | 'tracks' | 'preview';

export const tabList: { value: MusicTab; label: string }[] = [
  { value: 'basic', label: '基础设置' },
  { value: 'tracks', label: '自定义歌曲' },
  { value: 'preview', label: '效果预览' },
];

export type MusicEditor = ReturnType<typeof useMusicEditor>;

/**
 * 音乐播放器设置页的统一逻辑层：
 * 管理所有配置 state / dirty 追踪 / 保存（参照 useLive2dEditor 模式）。
 */
export function useMusicEditor() {
  const site = useSiteStore();
  const { enqueueSnackbar } = useSnackbar();
  const [tab, setTab] = useState<MusicTab>('basic');
  const [saving, setSaving] = useState(false);

  const current = site.config.music || DEFAULT_MUSIC_CONFIG;

  const [enabled, setEnabled] = useState(current.enabled);
  const [playlistId, setPlaylistId] = useState(current.playlistId);
  const [volume, setVolume] = useState<number>(current.volume);
  const [playMode, setPlayMode] = useState<MusicPlayMode>(current.playMode);
  const [autoplay, setAutoplay] = useState(current.autoplay);
  const [showLyric, setShowLyric] = useState(current.showLyric);
  const [memory, setMemory] = useState(current.memory);
  const [position, setPosition] = useState<'left' | 'right'>(current.position);
  const [showInAdmin, setShowInAdmin] = useState(current.showInAdmin);
  const [showPage, setShowPage] = useState(current.showPage);
  const [imageProxy, setImageProxy] = useState(current.imageProxy ?? false);
  const [tracks, setTracks] = useState<MusicTrack[]>(current.tracks ?? []);
  const [inputError, setInputError] = useState('');

  useEffect(() => {
    const cfg = site.config.music || DEFAULT_MUSIC_CONFIG;
    setEnabled(cfg.enabled);
    setPlaylistId(cfg.playlistId);
    setVolume(cfg.volume);
    setPlayMode(cfg.playMode);
    setAutoplay(cfg.autoplay);
    setShowLyric(cfg.showLyric);
    setMemory(cfg.memory);
    setPosition(cfg.position);
    setShowInAdmin(cfg.showInAdmin);
    setShowPage(cfg.showPage);
    setImageProxy(cfg.imageProxy ?? false);
    setTracks(cfg.tracks ?? []);
  }, [site.config.music]);

  const isDirty = useMemo(() => {
    const cfg = site.config.music || DEFAULT_MUSIC_CONFIG;
    return (
      enabled !== cfg.enabled ||
      playlistId.trim() !== cfg.playlistId ||
      volume !== cfg.volume ||
      playMode !== cfg.playMode ||
      autoplay !== cfg.autoplay ||
      showLyric !== cfg.showLyric ||
      memory !== cfg.memory ||
      position !== cfg.position ||
      showInAdmin !== cfg.showInAdmin ||
      showPage !== cfg.showPage ||
      imageProxy !== (cfg.imageProxy ?? false) ||
      JSON.stringify(tracks) !== JSON.stringify(cfg.tracks ?? [])
    );
  }, [enabled, playlistId, volume, playMode, autoplay, showLyric, memory, position, showInAdmin, showPage, imageProxy, tracks, site.config.music]);

  const buildConfig = (): MusicPlayerConfig => ({
    enabled,
    // API 地址写死使用默认服务，不提供修改入口
    apiUrl: DEFAULT_MUSIC_CONFIG.apiUrl,
    playlistId: playlistId.trim(),
    tracks: tracks
      .filter((t) => t.url && t.url.trim())
      .map((t) => ({
        audioId: Number(t.audioId) || 0,
        title: (t.title || '未命名音频').trim(),
        artist: (t.artist || '').trim(),
        album: (t.album || '').trim(),
        cover: (t.cover || '').trim(),
        url: t.url.trim(),
        duration: Math.max(0, Number(t.duration) || 0),
      })),
    volume: Math.max(0, Math.min(1, Number(volume) || 0)),
    playMode,
    autoplay,
    showLyric,
    memory,
    position,
    showInAdmin,
    showPage,
    imageProxy,
  });

  const resetToDefault = () => {
    const cfg = DEFAULT_MUSIC_CONFIG;
    setEnabled(cfg.enabled);
    setPlaylistId(cfg.playlistId);
    setVolume(cfg.volume);
    setPlayMode(cfg.playMode);
    setAutoplay(cfg.autoplay);
    setShowLyric(cfg.showLyric);
    setMemory(cfg.memory);
    setPosition(cfg.position);
    setShowInAdmin(cfg.showInAdmin);
    setShowPage(cfg.showPage);
    setImageProxy(cfg.imageProxy ?? false);
    setTracks([]);
  };

  const save = async () => {
    if (!isDirty) return true;
    // 保存前校验：歌单 ID 必须是纯数字
    const id = playlistId.trim();
    if (id && !isValidPlaylistId(id)) {
      setInputError('歌单 ID 格式不正确，请输入纯数字 ID');
      enqueueSnackbar('请输入有效的歌单 ID', { variant: 'error' });
      return false;
    }
    setSaving(true);
    const ok = await site.saveConfig({ music: buildConfig() });
    setSaving(false);
    if (ok) {
      enqueueSnackbar('音乐播放器设置已保存', { variant: 'success' });
    } else {
      enqueueSnackbar('保存失败，请稍后再试', { variant: 'error' });
    }
    return ok;
  };

  return {
    tab,
    setTab,
    saving,
    isDirty,
    current,
    enabled,
    setEnabled,
    playlistId,
    setPlaylistId,
    volume,
    setVolume,
    playMode,
    setPlayMode,
    autoplay,
    setAutoplay,
    showLyric,
    setShowLyric,
    memory,
    setMemory,
    position,
    setPosition,
    showInAdmin,
    setShowInAdmin,
    showPage,
    setShowPage,
    imageProxy,
    setImageProxy,
    tracks,
    setTracks,
    inputError,
    setInputError,
    buildConfig,
    save,
    resetToDefault,
  };
}
