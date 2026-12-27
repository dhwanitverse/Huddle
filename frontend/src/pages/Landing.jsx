import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@mui/material";
import { ArrowRight, MessageSquareText, Image, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "../components/Identity";
import { BRAND } from "../config/brand";
import { api } from "../services/api";
import { useSession } from "../context/Session";

export default function Landing() {
  const { user, ready } = useSession();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/community/stats")
      .then((res) => setStats(res.data.data))
      .catch(() => {});
  }, []);

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-header-inner">
          <Brand to="/" />
          <nav className="landing-nav" aria-label="Landing navigation">
            <Link to="/feed" className="landing-link">
              Explore Feed
            </Link>
            <Link to="/login" className="landing-link">
              Log in
            </Link>
            <Button
              component={Link}
              to="/signup"
              variant="contained"
              disableElevation
              sx={{
                bgcolor: "#18181b",
                color: "#ffffff",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: "10px",
                px: 2.5,
                py: 1,
                "&:hover": { bgcolor: "#27272a" },
              }}
            >
              Get started
            </Button>
          </nav>
        </div>
      </header>

      <main className="landing-main">
        <section className="editorial-hero">
          <div className="hero-intro">
            <h1>A place for your <em>point of view.</em></h1>
            <p>Share the photos, field notes and small discoveries that make your day yours.</p>
            <div className="hero-controls"><Link className="hero-primary" to="/feed">Explore the feed <ArrowRight size={17}/></Link><Link to="/signup">Create an account</Link></div>
          </div>
          <figure className="hero-photo"><img alt="Still alpine water between steep mountain slopes" src="/auth-login.jpg"/></figure>
        </section>
        {stats && (
          <section className="landing-stats-strip" aria-label="Live community stats">
            <div>
              <strong>{stats.memberCount}</strong>
              <span>Members</span>
            </div>
            <div>
              <strong>{stats.totalPosts}</strong>
              <span>Posts shared</span>
            </div>
            <div>
              <strong>{stats.totalLikes}</strong>
              <span>Likes</span>
            </div>
            <div>
              <strong>{stats.totalComments}</strong>
              <span>Comments</span>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
