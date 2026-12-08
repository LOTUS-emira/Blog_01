import { useRef, useState } from 'react';
import {
  Box,
  Paper,
  Stack,
  Typography,
  Button,
  TextField,
  IconButton,
  Tooltip,
  Divider,
  alpha,
  CircularProgress,
} from '@mui/material';
import { CloudUpload, Delete, AddLink, ContentCopy } from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import type { MusicEditor } from './useMusicEditor';
import { uploadAudio, deleteAudio } from '@/api/audio';

const MAX_AUDIO_SIZE = 50 * 1024 * 1024;

export function MusicTracksPanel({ editor }: { editor: MusicEditor }) {
  const { enqueueSnackbar } = useSnackbar();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [extTitle, setExtTitle] = useState('');
  const [extArtist, setExtArtist] = useState('');
  const [extCover, setExtCover] = useState('');
  const [extUrl, setExtUrl] = useState('');

  const updateTrack = (index: number, patch: Partial<(typeof editor.tracks)[number]>) => {
    editor.setTracks(editor.tracks.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const handlePickFile = () => fileRef.current?.click();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      enqueueSnackbar('请选择音频文件（mp3 / m4a / wav / flac / ogg）', { variant: 'warning' });
      return;
    }
    if (file.size > MAX_AUDIO_SIZE) {
      enqueueSnackbar('音频文件不能超过 50MB', { variant: 'warning' });
      return;
    }

    setUploading(true);
    try {
      const res = await uploadAudio(file, { title: file.name.replace(/\.[^.]+$/, '') });
      editor.setTracks([
        ...editor.tracks,
        {
          audioId: res.id,
          title: res.title,
          artist: res.artist,
          album: res.album,
          cover: res.cover,
          url: res.url,
          duration: res.duration,
        },
      ]);
      enqueueSnackbar('音频上传成功，记得点击右下角保存', { variant: 'success' });
    } catch (err) {
      enqueueSnackbar(err instanceof Error ? err.message : '上传失败', { variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternal = () => {
    const url = extUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      enqueueSnackbar('音频地址必须以 http:// 或 https:// 开头', { variant: 'warning' });
      return;
    }
    editor.setTracks([
      ...editor.tracks,
      {
        audioId: 0,
        title: extTitle.trim() || '未命名音频',
        artist: extArtist.trim(),
        album: '',
        cover: extCover.trim(),
        url,
        duration: 0,
      },
    ]);
    setExtTitle('');
    setExtArtist('');
    setExtCover('');
    setExtUrl('');
    enqueueSnackbar('已添加外部音频，记得保存', { variant: 'success' });
  };

  const handleRemove = async (index: number) => {
    const track = editor.tracks[index];
    if (!track) return;
    if (track.audioId > 0) {
      const ok = window.confirm('删除后会同时移除已上传的音频文件，是否继续？');
      if (!ok) return;
      const deleted = await deleteAudio(track.audioId);
      if (!deleted) {
        enqueueSnackbar('音频文件删除失败，请稍后重试', { variant: 'error' });
        return;
      }
    }
    editor.setTracks(editor.tracks.filter((_, i) => i !== index));
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      enqueueSnackbar('播放地址已复制', { variant: 'success' });
    } catch {
      enqueueSnackbar('复制失败，请手动选择复制', { variant: 'warning' });
    }
  };

  return (
    <Stack spacing={3}>
      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: 1,
          bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
          上传音频
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          支持 mp3 / m4a / wav / flac / ogg，单文件不超过 50MB。文件保存在 Cloudflare R2；上传后需要点击右下角「保存设置」才会写入播放列表。
        </Typography>
        <input ref={fileRef} type="file" accept="audio/*" hidden onChange={handleUpload} />
        <Button
          variant="contained"
          startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <CloudUpload />}
          disabled={uploading}
          onClick={handlePickFile}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          {uploading ? '上传中...' : '选择音频文件'}
        </Button>
      </Paper>

      <Paper elevation={0} sx={{ p: 3, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>
          添加外部音频链接
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          不占用站点存储，适合已经在对象存储 / CDN 上的音频。需要是可直接播放的音频直链。
        </Typography>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="歌曲名"
              size="small"
              fullWidth
              value={extTitle}
              onChange={(e) => setExtTitle(e.target.value)}
            />
            <TextField
              label="歌手"
              size="small"
              fullWidth
              value={extArtist}
              onChange={(e) => setExtArtist(e.target.value)}
            />
          </Stack>
          <TextField
            label="封面图片地址（可选）"
            size="small"
            fullWidth
            value={extCover}
            onChange={(e) => setExtCover(e.target.value)}
          />
          <TextField
            label="音频地址（http/https）"
            size="small"
            fullWidth
            value={extUrl}
            onChange={(e) => setExtUrl(e.target.value)}
          />
          <Box>
            <Button
              variant="outlined"
              startIcon={<AddLink />}
              onClick={handleAddExternal}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
            >
              添加
            </Button>
          </Box>
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ p: 3, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
          曲目列表（{editor.tracks.length}）
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          自建曲目会排在网易云歌单之前播放；歌单 ID 留空时只播放这里的曲目。
        </Typography>

        {editor.tracks.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            还没有曲目，先上传音频或添加外链。
          </Typography>
        ) : (
          <Stack spacing={2} divider={<Divider flexItem />}>
            {editor.tracks.map((track, index) => (
              <Stack key={`${track.url}-${index}`} spacing={1.5}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, flex: 1, minWidth: 0 }} noWrap>
                    {index + 1}. {track.title || '未命名音频'}
                  </Typography>
                  <Tooltip title="复制播放地址">
                    <IconButton size="small" onClick={() => copyUrl(track.url)}>
                      <ContentCopy fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="删除">
                    <IconButton size="small" color="error" onClick={() => handleRemove(index)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    label="歌曲名"
                    size="small"
                    fullWidth
                    value={track.title}
                    onChange={(e) => updateTrack(index, { title: e.target.value })}
                  />
                  <TextField
                    label="歌手"
                    size="small"
                    fullWidth
                    value={track.artist}
                    onChange={(e) => updateTrack(index, { artist: e.target.value })}
                  />
                </Stack>
                <TextField
                  label="封面图片地址（可选）"
                  size="small"
                  fullWidth
                  value={track.cover}
                  onChange={(e) => updateTrack(index, { cover: e.target.value })}
                />
                <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                  {track.audioId > 0 ? '已上传到本站 R2：' : '外部链接：'}
                  {track.url}
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
