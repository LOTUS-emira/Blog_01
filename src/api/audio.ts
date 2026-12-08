import { API_BASE, apiDelete } from './client';
import { getToken } from '@/utils/token';

export interface UploadAudioResult {
  id: number;
  url: string;
  size: number;
  title: string;
  artist: string;
  album: string;
  cover: string;
  duration: number;
}

export interface UploadAudioMeta {
  title?: string;
  artist?: string;
  album?: string;
  cover?: string;
  duration?: number;
}

/** 上传音频到 R2（multipart/form-data，浏览器自动设置 boundary） */
export async function uploadAudio(file: File, meta: UploadAudioMeta = {}): Promise<UploadAudioResult> {
  const token = getToken();
  const form = new FormData();
  form.append('file', file, file.name);
  if (meta.title) form.append('title', meta.title);
  if (meta.artist) form.append('artist', meta.artist);
  if (meta.album) form.append('album', meta.album);
  if (meta.cover) form.append('cover', meta.cover);
  if (meta.duration) form.append('duration', String(meta.duration));

  const res = await fetch(`${API_BASE}/api/v1/admin/audio`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });

  let data: { code: number; data?: UploadAudioResult; msg?: string };
  try {
    data = await res.json();
  } catch {
    throw new Error(`上传失败（HTTP ${res.status}）`);
  }
  if (data.code !== 0 || !data.data) {
    throw new Error(data.msg || '音频上传失败');
  }
  return data.data;
}

/** 删除已上传的音频文件（同时清理 R2 对象与数据库记录） */
export async function deleteAudio(id: number): Promise<boolean> {
  const res = await apiDelete<unknown>(`/api/v1/admin/audio/${id}`);
  return res.code === 0;
}
