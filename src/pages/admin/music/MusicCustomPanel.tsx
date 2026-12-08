import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  TextField,
  Button,
  IconButton,
  CircularProgress,
  alpha,
  Tooltip,
} from '@mui/material';
import { QueueMusic, Add, Delete, MusicNote, InfoOutlined } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import type { MusicEditor } from './useMusicEditor';
import {
  DEFAULT_MUSIC_CONFIG,
  parseSongId,
  isValidSongId,
  fetchCustomSongMeta,
  getProxyImageUrl,
  type CustomSongMeta,
} from '@/components/MusicPlayer/musicUtils';

export function MusicCustomPanel({ editor }: { editor: MusicEditor }) {
  const { customSongs, addCustomSong, removeCustomSong, playlistId, current } = editor;
  const { enqueueSnackbar } = useSnackbar();
  const apiUrl = current?.apiUrl || DEFAULT_MUSIC_CONFIG.apiUrl;

  const [input, setInput] = useState('');
  const [resolving, setResolving] = useState(false);
  const [preview, setPreview] = useState<CustomSongMeta | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [metaCache, setMetaCache] = useState<Record<string, CustomSongMeta>>({});
  const [loadingMeta, setLoadingMeta] = useState(false);

  // 为已添加的单曲拉取元数据用于展示（歌名/歌手/封面）
  useEffect(() => {
    const missing = customSongs.filter((id) => !metaCache[id]);
    if (missing.length === 0) return;
    let cancelled = false;
    setLoadingMeta(true);
    Promise.all(missing.map((id) => fetchCustomSongMeta(apiUrl, id).then((m) => [id, m] as const)))
      .then((entries) => {
        if (cancelled) return;
        setMetaCache((prev) => {
          const next = { ...prev };
          for (const [id, m] of entries) {
            if (m) next[id] = m;
          }
          return next;
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingMeta(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customSongs, apiUrl]);

  const handleResolve = async () => {
    if (!input.trim()) return;
    setPreviewError('');
    setPreview(null);
    const id = parseSongId(input);
    if (!isValidSongId(id)) {
      setPreviewError('无法识别歌曲 ID，请粘贴网易云歌曲链接或纯数字 ID');
      return;
    }
    setResolving(true);
    try {
      const meta = await fetchCustomSongMeta(apiUrl, id);
      if (meta) {
        setPreview(meta);
      } else {
        setPreviewError('未找到该歌曲，可能已下架或无版权');
      }
    } finally {
      setResolving(false);
    }
  };

  const handleAdd = () => {
    if (!preview) return;
    const id = String(preview.id);
    if (customSongs.includes(id)) {
      enqueueSnackbar('该歌曲已在列表中', { variant: 'warning' });
      return;
    }
    addCustomSong(id);
    setMetaCache((prev) => (prev[id] ? prev : { ...prev, [id]: preview! }));
    setInput('');
    setPreview(null);
    enqueueSnackbar(`已添加：${preview.name}`, { variant: 'success' });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleResolve();
    }
  };

  const hasPlaylist = !!playlistId?.trim();

  return (
    <Stack spacing={3}>
      {/* 说明 */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          borderRadius: 1,
          border: '1px solid',
          borderColor: (t) => alpha(t.palette.info.main, 0.2),
          bgcolor: (t) => alpha(t.palette.info.main, 0.04),
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <InfoOutlined sx={{ color: 'info.main', mt: 0.25, fontSize: 20 }} />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'info.main' }}>
              自定义单曲
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.7, mt: 0.25 }}>
              添加网易云单曲 ID，与歌单合并播放（单曲排在最前面）。无需开通 R2，仅依赖公共音乐解析接口。
              <br />
              获取方法：网易云音乐 → 歌曲 → 分享 → 复制链接，粘贴到下方解析。
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* 添加单曲 */}
      <Paper elevation={0} sx={{ p: 3, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <QueueMusic sx={{ color: 'primary.main' }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            添加单曲
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            fullWidth
            size="small"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setPreviewError('');
              setPreview(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="粘贴网易云歌曲链接或纯数字 ID"
            error={!!previewError}
            helperText={previewError || '支持：https://music.163.com/song?id=xxx 或 163cn.tv 分享链接'}
            sx={{ flex: 1 }}
          />
          <Button
            variant="contained"
            onClick={handleResolve}
            disabled={resolving || !input.trim()}
            sx={{ minWidth: 96, alignSelf: 'flex-start' }}
          >
            {resolving ? <CircularProgress size={18} color="inherit" /> : '解析'}
          </Button>
        </Stack>

        {/* 解析预览 */}
        {preview && (
          <Box
            sx={{
              mt: 2,
              p: 2,
              borderRadius: 1,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              bgcolor: (t) => alpha(t.palette.primary.main, 0.05),
              border: '1px solid',
              borderColor: (t) => alpha(t.palette.primary.main, 0.2),
            }}
          >
            {preview.cover ? (
              <Box
                component="img"
                src={getProxyImageUrl(preview.cover)}
                alt={preview.name}
                sx={{ width: 56, height: 56, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <Box sx={{ width: 56, height: 56, borderRadius: 1, bgcolor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <MusicNote sx={{ color: 'text.disabled' }} />
              </Box>
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {preview.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {preview.artist}
                {preview.album ? ` · ${preview.album}` : ''}
              </Typography>
              <Typography variant="caption" color="text.disabled" sx={{ display: 'block' }}>
                ID: {preview.id}
              </Typography>
            </Box>
            <Button variant="contained" size="small" startIcon={<Add />} onClick={handleAdd}>
              添加
            </Button>
          </Box>
        )}
      </Paper>

      {/* 已添加列表 */}
      <Paper elevation={0} sx={{ p: 3, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <QueueMusic sx={{ color: 'primary.main' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              已添加单曲
            </Typography>
            <Typography variant="caption" color="text.secondary">
              （{customSongs.length} 首）
            </Typography>
          </Stack>
          {loadingMeta && <CircularProgress size={16} />}
        </Stack>

        {/* 歌单状态提示 */}
        <Box
          sx={{
            mb: 2,
            p: 1.5,
            borderRadius: 1,
            fontSize: '0.8rem',
            lineHeight: 1.6,
            bgcolor: (t) => (hasPlaylist ? alpha(t.palette.warning.main, 0.06) : alpha(t.palette.success.main, 0.06)),
            border: '1px solid',
            borderColor: (t) => (hasPlaylist ? alpha(t.palette.warning.main, 0.2) : alpha(t.palette.success.main, 0.2)),
            color: hasPlaylist ? 'warning.main' : 'success.main',
          }}
        >
          {hasPlaylist
            ? `当前还配置了网易云歌单（ID: ${playlistId}），自定义单曲会排在歌单最前。若只想播放自定义单曲，请在「基础设置」清空歌单 ID。`
            : '当前未配置网易云歌单，播放器将只播放以下自定义单曲。'}
        </Box>

        {customSongs.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            暂无自定义单曲，在上方添加第一首吧
          </Typography>
        ) : (
          <Stack spacing={1}>
            {customSongs.map((id, index) => {
              const meta = metaCache[id];
              return (
                <Box
                  key={id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: 1.5,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: (t) => alpha(t.palette.primary.main, 0.02),
                  }}
                >
                  <Typography variant="caption" sx={{ width: 24, flexShrink: 0, textAlign: 'right', color: 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>
                    {index + 1}
                  </Typography>
                  {meta?.cover ? (
                    <Box
                      component="img"
                      src={getProxyImageUrl(meta.cover)}
                      alt={meta.name}
                      sx={{ width: 44, height: 44, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <Box sx={{ width: 44, height: 44, borderRadius: 1, bgcolor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <MusicNote sx={{ color: 'text.disabled', fontSize: 20 }} />
                    </Box>
                  )}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {meta?.name || (loadingMeta ? '加载中...' : `歌曲 ${id}`)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {meta?.artist || `ID: ${id}`}
                    </Typography>
                  </Box>
                  <Tooltip title="删除">
                    <IconButton size="small" onClick={() => removeCustomSong(id)} sx={{ color: 'text.secondary' }}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            })}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
