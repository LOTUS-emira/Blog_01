import { Box, Container, Fade, Paper, Typography, alpha } from '@mui/material';
import { Description } from '@mui/icons-material';

export function Templates() {
  return (
    <Fade in timeout={400}>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 }, pb: { xs: 8, md: 12 } }}>
        <Typography
          variant="h4"
          component="h1"
          sx={{ fontWeight: 800, mb: 1, fontSize: { xs: '1.5rem', sm: '2rem' } }}
        >
          文档模板
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          常用文档模板下载与参考
        </Typography>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, md: 8 },
            borderRadius: 1,
            textAlign: 'center',
            boxShadow: (theme) =>
              theme.palette.mode === 'light'
                ? `0 8px 40px ${alpha(theme.palette.primary.main, 0.08)}`
                : `0 8px 40px ${alpha(theme.palette.common.black, 0.3)}`,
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
            <Description />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            模板整理中
          </Typography>
          <Typography variant="body2" color="text.secondary">
            这里将提供常用文档模板，敬请期待。
          </Typography>
        </Paper>
      </Container>
    </Fade>
  );
}
