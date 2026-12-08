import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
} from '@mui/material';
import {
  Add,
  ArrowDownward,
  ArrowUpward,
  DeleteOutline,
  Edit,
  OpenInNew,
} from '@mui/icons-material';
import { useSnackbar } from 'notistack';
import { useSiteStore } from '@/stores/siteStore';
import { ConfirmDialog } from '@/components/Common/ConfirmDialog';
import { FloatingSaveButton } from '@/components/Common/FloatingSaveButton';
import { Loading } from '@/components/Common/Loading';
import type { SiteNavLink } from '@/types';

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function isValidUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url) || /^\/.+/.test(url);
}

interface LinkFormData {
  title: string;
  url: string;
  description: string;
  category: string;
}

const emptyForm: LinkFormData = { title: '', url: '', description: '', category: '' };

interface LinkEditDialogProps {
  open: boolean;
  item: SiteNavLink | null;
  categories: string[];
  onClose: () => void;
  onSave: (data: LinkFormData) => void;
}

function LinkEditDialog({ open, item, categories, onClose, onSave }: LinkEditDialogProps) {
  const [form, setForm] = useState<LinkFormData>(emptyForm);
  const [errors, setErrors] = useState<Partial<Record<keyof LinkFormData, string>>>({});

  useEffect(() => {
    if (!open) return;
    setForm(
      item
        ? {
            title: item.title,
            url: item.url,
            description: item.description || '',
            category: item.category || '',
          }
        : { ...emptyForm }
    );
    setErrors({});
  }, [open, item]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Partial<Record<keyof LinkFormData, string>> = {};
    if (!form.title.trim()) nextErrors.title = '请输入站点名称';
    if (!form.url.trim()) nextErrors.url = '请输入站点地址';
    else if (!isValidUrl(form.url.trim())) nextErrors.url = '地址需以 http(s):// 或 / 开头';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onSave({
      title: form.title.trim(),
      url: form.url.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>{item ? '编辑站点' : '新增站点'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="站点名称"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              error={Boolean(errors.title)}
              helperText={errors.title}
              fullWidth
              autoFocus
            />
            <TextField
              label="站点地址"
              value={form.url}
              onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))}
              error={Boolean(errors.url)}
              helperText={errors.url || '支持 https:// 外链或 / 开头的站内路径'}
              fullWidth
              placeholder="https://example.com"
            />
            <TextField
              label="分类（可选）"
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              fullWidth
              placeholder={categories[0] || '如：开发工具'}
            />
            <TextField
              label="描述（可选）"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              fullWidth
              multiline
              minRows={2}
              inputProps={{ maxLength: 120 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="submit" variant="contained">
            确定
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export function AdminSiteNav() {
  const { config, loaded, saveConfig } = useSiteStore();
  const { enqueueSnackbar } = useSnackbar();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [links, setLinks] = useState<SiteNavLink[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SiteNavLink | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SiteNavLink | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    setTitle(config.siteNav?.title || '');
    setSubtitle(config.siteNav?.subtitle || '');
    setLinks(config.siteNav?.links || []);
  }, [loaded, config.siteNav]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    links.forEach((link) => {
      if (link.category?.trim()) unique.add(link.category.trim());
    });
    return Array.from(unique);
  }, [links]);

  const isDirty = useMemo(() => {
    const current = JSON.stringify({
      title: config.siteNav?.title || '',
      subtitle: config.siteNav?.subtitle || '',
      links: config.siteNav?.links || [],
    });
    const next = JSON.stringify({ title, subtitle, links });
    return current !== next;
  }, [config.siteNav, title, subtitle, links]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const ok = await saveConfig({
        siteNav: {
          title: title.trim(),
          subtitle: subtitle.trim(),
          links,
        },
      });
      if (ok) {
        enqueueSnackbar('网站导航已保存', { variant: 'success' });
      } else {
        enqueueSnackbar('保存失败，请稍后重试', { variant: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDialogSave = (data: LinkFormData) => {
    if (editingItem) {
      setLinks((prev) => prev.map((link) => (link.id === editingItem.id ? { ...link, ...data } : link)));
    } else {
      setLinks((prev) => [...prev, { id: generateId(), ...data }]);
    }
    setDialogOpen(false);
    setEditingItem(null);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    setLinks((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setLinks((prev) => prev.filter((link) => link.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  if (!loaded) return <Loading text="加载网站导航..." />;

  return (
    <Box sx={{ pb: 6 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
          网站导航
        </Typography>
        <Typography variant="body2" color="text.secondary">
          管理前台「网站导航」页面的站点卡片，仅站主可编辑。
        </Typography>
      </Box>

      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, borderRadius: 1, mb: 3 }}>
        <Stack spacing={2}>
          <TextField
            label="页面标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="网站导航"
            fullWidth
          />
          <TextField
            label="页面副标题"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="收集常用站点与工具，持续整理更新"
            fullWidth
          />
        </Stack>
      </Paper>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          站点列表（{links.length}）
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {
            setEditingItem(null);
            setDialogOpen(true);
          }}
        >
          新增站点
        </Button>
      </Box>

      {links.length === 0 ? (
        <Paper
          elevation={0}
          sx={{ py: 8, textAlign: 'center', borderRadius: 1, border: '1px dashed', borderColor: 'divider' }}
        >
          <Typography variant="body2" color="text.secondary">
            还没有添加站点，点击右上角「新增站点」开始。
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {links.map((link, index) => (
            <Card
              key={link.id}
              elevation={0}
              sx={{
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: (theme) =>
                  theme.palette.mode === 'light'
                    ? `0 2px 12px ${alpha(theme.palette.primary.main, 0.05)}`
                    : `0 2px 12px ${alpha(theme.palette.common.black, 0.2)}`,
              }}
            >
              <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                      {link.title}
                    </Typography>
                    {link.category && <Chip label={link.category} size="small" sx={{ height: 20 }} />}
                  </Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    component="a"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, mt: 0.5, wordBreak: 'break-all' }}
                  >
                    {link.url}
                    <OpenInNew sx={{ fontSize: 12 }} />
                  </Typography>
                  {link.description && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {link.description}
                    </Typography>
                  )}
                </Box>
                <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
                  <IconButton size="small" disabled={index === 0} onClick={() => moveItem(index, -1)} aria-label="上移">
                    <ArrowUpward fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    disabled={index === links.length - 1}
                    onClick={() => moveItem(index, 1)}
                    aria-label="下移"
                  >
                    <ArrowDownward fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => {
                      setEditingItem(link);
                      setDialogOpen(true);
                    }}
                    aria-label="编辑"
                  >
                    <Edit fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => setDeleteTarget(link)} aria-label="删除">
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <LinkEditDialog
        open={dialogOpen}
        item={editingItem}
        categories={categories}
        onClose={() => {
          setDialogOpen(false);
          setEditingItem(null);
        }}
        onSave={handleDialogSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除站点"
        content={`确定删除「${deleteTarget?.title || ''}」吗？`}
        confirmText="删除"
        confirmColor="error"
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <FloatingSaveButton show={isDirty} saving={saving} onClick={handleSave} label="保存网站导航" />
    </Box>
  );
}
