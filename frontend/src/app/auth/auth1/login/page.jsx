"use client";

import Link from 'next/link';
import Box from '@mui/material/Box';
import { Grid } from '@mui/material';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import PageContainer from '@/app/components/container/PageContainer';
import Logo from '@/app/(DashboardLayout)/layout/shared/logo/Logo';
import AuthLogin from '../../authForms/AuthLogin';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import Image from "next/image";

export default function Login() {
  return (
    (<PageContainer title="Login Page" description="this is Sample page">
      <Grid
        container
        spacing={0}
        sx={{
          justifyContent: "center",
          height: '100vh'
        }}>
        <Grid
          sx={{
            position: 'relative',
            '&:before': {
              content: '""',
              background: 'radial-gradient(#d2f1df, #d3d7fa, #bad8f4)',
              backgroundSize: '400% 400%',
              animation: 'gradient 15s ease infinite',
              position: 'absolute',
              height: '100%',
              width: '100%',
              opacity: '0.3',
            },
          }}
          size={{
            xs: 12,
            sm: 12,
            lg: 7,
            xl: 8
          }}>
          <Box sx={{
            position: "relative"
          }}>
            
            <Box
              sx={{
                alignItems: "center",
                justifyContent: "center",
                height: 'calc(100vh - 75px)',

                display: {
                  xs: 'none',
                  lg: 'flex',
                }
              }}>
              <div style={{ width: '800px', height: '800px', position: 'relative' }}>
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: "50%",
                    transform: "translateX(-50%)",
                    textAlign: "center",
                    zIndex: 1,
                  }}
                  className="fade-up"
                >
                  <h2>Tổng Kho Xăng Dầu Phước Khánh</h2>

                  <style jsx>{`
                    .fade-up {
                      animation: fadeUp 1.2s ease-out forwards;
                    }
                    @keyframes fadeUp {
                      0% {
                        opacity: 0;
                        transform: translate(-50%, 30px);
                      }
                      100% {
                        opacity: 1;
                        transform: translate(-50%, 0);
                      }
                    }
                  `}</style>
                </div>
                <DotLottieReact
                  src="/animations/pipes.lottie"
                  loop
                  autoplay
                />
              </div>
            </Box>
          </Box>
        </Grid>
        <Grid
          size={{
            xs: 12,
            sm: 12,
            lg: 5,
            xl: 4
          }}
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center"
          }}>
          <Box sx={{
            p: 4
          }}>
            <Box display={"flex"} justifyContent="center">
              <Image
                  src="/images/logos/tas-logo.png"
                  alt="logo"
                  width={220}
                  height={220}  // <-- thêm dòng này (có thể chỉnh tuỳ theo tỉ lệ ảnh thật)
                  priority
                  style={{
                    objectFit: "contain",
                    paddingTop: "10px",
                    paddingBottom: "10px",
                    display: "block"
                  }}
                />
            </Box>
            <AuthLogin
              title="Quản Lý Xuất Nhập Kho"
              subtext={
                <Typography variant="subtitle1" color="textSecondary" sx={{
                  mb: 1
                }}>
                  Đăng nhập để tiếp tục
                </Typography>
              }
            />
          </Box>
        </Grid>
      </Grid>
    </PageContainer>)
  );
};


