"use client";

import React, { useContext } from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { styled, useTheme } from "@mui/material/styles";

import Header from "./layout/vertical/header/Header";
import Sidebar from "./layout/vertical/sidebar/Sidebar";
import Navigation from "./layout/horizontal/navbar/Navigation";
import HorizontalHeader from "./layout/horizontal/header/Header";
import Customizer from "./layout/shared/customizer/Customizer";

import { CustomizerContext } from "@/app/context/ClientCustomizerContext/customizerContext";
import config from "@/utils/config";
import AuthGuard from "@/app/components/AuthGuard";

/* -------------------- Styled Components -------------------- */

const MainWrapper = styled("div")(() => ({
  display: "flex",
  minHeight: "100vh",
  width: "100%",
}));

const PageWrapper = styled("div")(() => ({
  display: "flex",
  flexDirection: "column",
  flexGrow: 1,
  minHeight: "100vh",
  width: "100%",
}));

const Footer = styled("footer")(({ theme }) => ({
  width: "100%",
  background: theme.palette.background.paper,
  borderTop: `1px solid ${theme.palette.divider}`,
  padding: "16px 0",
  textAlign: "center",
}));

/* -------------------- Layout -------------------- */

export default function RootLayout({ children }) {
  const { activeLayout, isLayout, activeMode, isCollapse } =
    useContext(CustomizerContext);

  const theme = useTheme();
  const MiniSidebarWidth = config.miniSidebarWidth;

  return (
    <AuthGuard>
      <MainWrapper
        className={activeMode === "dark" ? "darkbg mainwrapper" : "mainwrapper"}
      >
        {/* Sidebar */}
        {activeLayout !== "horizontal" && <Sidebar />}

        {/* Page */}
        <PageWrapper
          sx={{
            ...(isCollapse === "mini-sidebar" && {
              [theme.breakpoints.up("lg")]: {
                ml: `${MiniSidebarWidth}px`,
              },
            }),
          }}
        >
          {/* Header */}
          {activeLayout === "horizontal" ? <HorizontalHeader /> : <Header />}

          {/* Horizontal Nav */}
          {activeLayout === "horizontal" && <Navigation />}

          {/* Content */}
          <Container
            sx={{
              pt: 3,
              flex: 1, // ⭐ quan trọng: đẩy footer xuống đáy
              maxWidth: isLayout === "boxed" ? "lg" : "100%!important",
            }}
          >
            <Box sx={{ minHeight: 0 }}>{children}</Box>
          </Container>

          {/* Footer */}
          <Footer>
            <Typography variant="body2" color="text.secondary" fontSize={12}>
              Copyright © 2025{" "}
              <a
                href="https://vietcis.com.vn/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "#008000",
                  textDecoration: "none",
                  fontWeight: 600,
                }}
              >
                VIETCIS., JSC
              </a>
              . All rights reserved.
            </Typography>
          </Footer>

          {/* Customizer */}
          <Customizer />
        </PageWrapper>
      </MainWrapper>
    </AuthGuard>
  );
}
