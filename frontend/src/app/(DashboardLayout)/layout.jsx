"use client";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { styled, useTheme } from "@mui/material/styles";
import React, { useContext } from "react";
import Header from "./layout/vertical/header/Header";
import Sidebar from "./layout/vertical/sidebar/Sidebar";
import Customizer from "./layout/shared/customizer/Customizer";
import Navigation from "./layout/horizontal/navbar/Navigation";
import HorizontalHeader from "./layout/horizontal/header/Header";
import { CustomizerContext } from "@/app/context/ClientCustomizerContext/customizerContext";
import config from "@/utils/config";
import AuthGuard from "@/app/components/AuthGuard";

const MainWrapper = styled("div")(() => ({
  display: "flex",
  minHeight: "100vh",
  width: "100%",
}));

const PageWrapper = styled("div")(() => ({
  display: "flex",
  flexGrow: 1,
  paddingBottom: "60px",
  flexDirection: "column",
  zIndex: 1,
  width: "100%",
  backgroundColor: "transparent",
}));

const Footer = styled("footer")(({ theme }) => ({
  width: "100%",
  background: theme.palette.background.paper,
  borderTop: `1px solid ${theme.palette.divider}`,
  padding: "16px 0",
  textAlign: "center",
  position: "sticky",
  bottom: 0,
  zIndex: 1000
}));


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
        {/* ------------------------------------------- */}
        {/* Sidebar */}
        {/* ------------------------------------------- */}

        {activeLayout === "horizontal" ? "" : <Sidebar />}

        {/* ------------------------------------------- */}
        {/* Main Wrapper */}
        {/* ------------------------------------------- */}
        <PageWrapper
          className="page-wrapper"
          sx={{
            ...(isCollapse === "mini-sidebar" && {
              [theme.breakpoints.up("lg")]: {
                ml: `${MiniSidebarWidth}px`,
              },
            }),
          }}
        >
          {/* ------------------------------------------- */}
          {/* Header */}
          {/* ------------------------------------------- */}
          {activeLayout === "horizontal" ? <HorizontalHeader /> : <Header />}
          {/* PageContent */}
          {activeLayout === "horizontal" ? <Navigation /> : ""}
          <Container
            sx={{
              pt: "30px",
              maxWidth: isLayout === "boxed" ? "lg" : "100%!important",
            }}
          >
            {/* ------------------------------------------- */}
            {/* PageContent */}
            {/* ------------------------------------------- */}

            <Box sx={{ minHeight: "calc(100vh - 170px)" }}>{children}</Box>

            {/* ------------------------------------------- */}
            {/* End Page */}
            {/* ------------------------------------------- */}

          </Container>
          <Footer>
            <Typography
              variant="body2"
              color="text.secondary"
              style={{
                fontSize: "12px",
                textAlign: "center",
              }}
            >
              Copyright © 2025{" "}
              <a
                href="https://vietcis.com.vn/"
                target="_blank"
                style={{
                  color: "#008000",
                  textDecoration: "none",
                  fontWeight: "bold",
                }}
              >
                VIETCIS,.JSC
              </a>
              . All rights reserved.
            </Typography>
          </Footer>
          <Customizer />
        </PageWrapper>
      </MainWrapper>
    </AuthGuard>
  );
}
