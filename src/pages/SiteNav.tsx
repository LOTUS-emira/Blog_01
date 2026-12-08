import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  Fade,
  InputBase,
  Typography,
  alpha,
} from '@mui/material';
import { Edit, OpenInNew, Search, TravelExplore } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useSiteStore } from '@/stores/siteStore';
import { useAuthStore } from '@/stores/authStore';
import { isSuperAdmin } from '@/utils/permission';

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function SiteNav() {
  const { config } = useSiteStore();
  const { user } = useAuthStore();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('全部');

  const siteNav = config.siteNav;
  const links = useMemo(() => siteNav?.links ?? [], [siteNav]);
  const categories = useMemo(() => {
    const unique = new Set<string>();
    links.forEach((link) => {
      const category = link.category?.trim();
      if (category) unique.add(category);
    });
    return ['全部', ...Array.from(unique)];
  }, [links]);

  const filteredLinks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return links.filter((link) => {
      const matchCategory = activeCategory === '全部' || link.category === activeCategory;
      if (!matchCategory) return false;
      if (!keyword) return true;
      return [link.title, link.description, link.url, link.category]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword));
    });
  }, [links, query, activeCategory]);

  const canEdit = isSuperAdmin(user?.role);

  return (
    <Fade in timeout={400}>
      <Box sx={{ py: { xs: 4, md: 8 }, pb: { xs: 8, md: 12 } }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2,
            mb: 4,
          }}
        >
          <Box>
            <Typography
              variant="h4"
              component="h1"
              sx={{ fontWeight: 800, mb: 1, fontSize: { xs: '1.5rem', sm: '2rem' } }}
            >
              {siteNav?.title || '网站导航'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {siteNav?.subtitle || '收集常用站点与工具，持续整理更新'}
            </Typography>
          </Box>
          {canEdit && (
            <Button
              component={Link}
              to="/admin/site-nav"
              variant="outlined"
              startIcon={<Edit />}
              sx={{ borderRadius: 1, fontWeight: 600, flexShrink: 0 }}
            >
              编辑导航
            </Button>
          )}
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 3 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              flex: { xs: '1 1 100%', sm: '0 1 320px' },
              px: 2,
              py: 0.75,
              borderRadius: 1,
              backgroundColor: (theme) =>
                theme.palette.mode === 'light'
                  ? alpha(theme.palette.primary.main, 0.06)
                  : alpha(theme.palette.common.white, 0.06),
            }}
          >
            <Search sx={{ fontSize: 20, color: 'text.secondary', mr: 1 }} />
            <InputBase
              fullWidth
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索站点名称、描述或网址..."
              inputProps={{ 'aria-label': '搜索导航站点' }}
              sx={{ typography: 'body2' }}
            />
          </Box>
          {categories.length > 1 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {categories.map((category) => (
                <Chip
                  key={category}
                  label={category}
                  size="small"
                  onClick={() => setActiveCategory(category)}
                  color={activeCategory === category ? 'primary' : 'default'}
                  variant={activeCategory === category ? 'filled' : 'outlined'}
                  sx={{ fontWeight: 600 }}
                />
              ))}
            </Box>
          )}
        </Box>

        {filteredLinks.length === 0 ? (
          <Box
            sx={{
              py: 10,
              textAlign: 'center',
              borderRadius: 2,
              border: '1px dashed',
              borderColor: 'divider',
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                mx: 'auto',
                mb: 2,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.1),
                color: 'primary.main',
              }}
            >
              <TravelExplore />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
              {links.length === 0 ? '还没有添加导航站点' : '没有匹配的站点'}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: canEdit && links.length === 0 ? 3 : 0 }}>
              {links.length === 0
                ? canEdit
                  ? '添加常用站点后，这里会自动生成导航卡片。'
                  : '站长正在整理中，敬请期待。'
                : '换个关键词或分类试试。'}
            </Typography>
            {canEdit && links.length === 0 && (
              <Button component={Link} to="/admin/site-nav" variant="contained" startIcon={<Edit />}>
                去添加
              </Button>
            )}
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
              gap: 2,
            }}
          >
            {filteredLinks.map((link) => (
              <Card
                key={link.id}
                elevation={0}
                sx={{
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: (theme) => theme.transitions.create(['transform', 'border-color', 'box-shadow']),
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: 'primary.main',
                    boxShadow: (theme) =>
                      `0 8px 24px ${alpha(theme.palette.primary.main, theme.palette.mode === 'light' ? 0.12 : 0.24)}`,
                  },
                }}
              >
                <CardActionArea
                  component="a"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ height: '100%', p: 2.5, alignItems: 'stretch' }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        flexShrink: 0,
                        borderRadius: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        color: 'primary.main',
                        backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.1),
                      }}
                    >
                      {(link.title || '?').slice(0, 1).toUpperCase()}
                    </Box>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                        {link.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {getHostname(link.url)}
                      </Typography>
                    </Box>
                    <OpenInNew sx={{ fontSize: 16, color: 'text.secondary', flexShrink: 0 }} />
                  </Box>
                  {link.description && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        minHeight: 42,
                      }}
                    >
                      {link.description}
                    </Typography>
                  )}
                  {link.category && (
                    <Chip
                      label={link.category}
                      size="small"
                      sx={{ mt: 1.5, height: 22, fontWeight: 600 }}
                      variant="outlined"
                    />
                  )}
                </CardActionArea>
              </Card>
            ))}
          </Box>
        )}
      </Box>
    </Fade>
  );
}
