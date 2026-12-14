/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { LandingPage } from './components/LandingPage';
import { HomePage } from './components/HomePage';
import { CalmHome } from './components/CalmHome';
import { BuildingSearchPage } from './components/BuildingSearchPage';
import { Dashboard } from './components/Dashboard';
import { BuildingDashboard } from './components/BuildingDashboard';
import { PlatformPage } from './components/PlatformPage';
import { FeaturesPage } from './components/FeaturesPage';
import { ContractorsPage } from './components/ContractorsPage';
import { PricingPage } from './components/PricingPage';
import { AuthPage } from './components/AuthPage';
import { ProfilePage } from './components/ProfilePage';
import { Layout } from './components/Layout';
import { PaymentPage } from './components/PaymentPage';
import { ContactPage } from './components/ContactPage';
import { MethodologyPage } from './components/MethodologyPage';
import { DataSourcesPage } from './components/DataSourcesPage';
import { AboutPage } from './components/AboutPage';
import { TeamPage } from './components/TeamPage';
import { SlidesPage } from './components/SlidesPage';
import { PrivacyPage, TermsPage, AccuracyPage } from './components/LegalPages';
import { BlogPage, CareersPage } from './components/CompanyPages';
import { BenchmarkingData } from './services/chicagoData';
import { SmallBusinessPage } from './components/SmallBusinessPage';
import { AgreementPage } from './components/AgreementPage';
import { ExplorerPage } from './components/intel/ExplorerPage';
import { BuildingProfile } from './components/intel/BuildingProfile';
import { ComparePage } from './components/intel/ComparePage';
import { PortfoliosPage } from './components/intel/PortfoliosPage';
import { AssistantPage } from './components/intel/AssistantPage';
import { ReportPage, BuildingSheet } from './components/intel/ReportPage';
import { TeamPage as TeamWorkspace } from './components/intel/TeamPage';
import { DevelopersPage } from './components/DevelopersPage';
import { SolutionsHub, SolutionPage } from './components/SolutionsPage';
import { WhyCivicPage } from './components/WhyCivicPage';
import { UpgradesPage } from './components/UpgradesPage';
import { ResourcesHub, ChicagoReport } from './components/ResourcesPage';
import { CitiesHub, CityDetail, CheckPage, CompliancePage, ComplianceReport } from './components/compliance/CompliancePages';
import { ToolsHub, RoiCalculator, BenchmarkingChecklist } from './components/ToolsPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function AppContent() {
  // Keep the open building across refreshes (per viewer, best effort).
  const [selectedBuilding, setSelectedBuildingState] = useState<BenchmarkingData | null>(() => {
    try { const v = sessionStorage.getItem('civic:building'); return v ? JSON.parse(v) : null; } catch { return null; }
  });
  const setSelectedBuilding = (b: BenchmarkingData | null) => {
    setSelectedBuildingState(b);
    try { b ? sessionStorage.setItem('civic:building', JSON.stringify(b)) : sessionStorage.removeItem('civic:building'); } catch { /* storage unavailable */ }
  };
  const navigate = useNavigate();

  const handleSelectBuilding = (building: BenchmarkingData) => {
    setSelectedBuilding(building);
    navigate('/dashboard');
  };
  // Any page can open a building in the dashboard with: dispatchEvent(new CustomEvent('civic:open', { detail: record }))
  useEffect(() => {
    const f = (e: Event) => { const d = (e as CustomEvent).detail; if (d) handleSelectBuilding(d); };
    window.addEventListener('civic:open', f);
    return () => window.removeEventListener('civic:open', f);
  });

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<CalmHome onSelect={handleSelectBuilding} />} />
        <Route path="home" element={<CalmHome onSelect={handleSelectBuilding} />} />
        <Route path="cinematic" element={<HomePage onSelect={handleSelectBuilding} />} />
        <Route path="classic" element={<LandingPage onSelect={handleSelectBuilding} />} />
        <Route path="search" element={<BuildingSearchPage onSelect={handleSelectBuilding} />} />
        <Route path="explorer" element={<ExplorerPage />} />
        <Route path="cities" element={<CitiesHub />} />
        <Route path="cities/:id" element={<CityDetail />} />
        <Route path="check" element={<CheckPage />} />
        <Route path="compliance" element={<CompliancePage />} />
        <Route path="compliance/report" element={<ComplianceReport />} />
        <Route path="building/:id" element={<BuildingProfile />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="portfolios" element={<PortfoliosPage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="workspace" element={<TeamWorkspace />} />
        <Route path="developers" element={<DevelopersPage />} />
        <Route path="solutions" element={<SolutionsHub />} />
        <Route path="solutions/:slug" element={<SolutionPage />} />
        <Route path="why-civic" element={<WhyCivicPage />} />
        <Route path="upgrades" element={<UpgradesPage />} />
        <Route path="resources" element={<ResourcesHub />} />
        <Route path="resources/chicago-report" element={<ChicagoReport />} />
        <Route path="tools" element={<ToolsHub />} />
        <Route path="tools/roi" element={<RoiCalculator />} />
        <Route path="tools/benchmarking-checklist" element={<BenchmarkingChecklist />} />
        <Route path="platform" element={<PlatformPage />} />
        <Route path="features" element={<PlatformPage />} />
        <Route path="contractors" element={<ContractorsPage />} />
        <Route path="pricing" element={<PricingPage />} />
        <Route path="small-business" element={<SmallBusinessPage />} />
        <Route path="agreement" element={<AgreementPage building={selectedBuilding} />} />
        <Route 
          path="dashboard" 
          element={
            selectedBuilding ? (
              <BuildingDashboard building={selectedBuilding} onBack={() => {
                setSelectedBuilding(null);
                navigate('/');
              }} />
            ) : (
              <div className="min-h-screen flex items-center justify-center bg-bg">
                <div className="text-center">
                  <p className="font-geist-mono text-[11px] uppercase tracking-[0.2em] text-primary/50 mb-4">Dashboard</p>
                  <h2 className="font-geist text-3xl text-primary mb-6">Pick a building to open its dashboard</h2>
                  <button 
                    onClick={() => navigate('/search')}
                    className="bg-accent hover:bg-accent-dark text-white px-6 py-3 rounded-full font-medium transition-colors shadow-sm"
                  >
                    Find a building
                  </button>
                </div>
              </div>
            )
          } 
        />
        <Route path="profile" element={<ProfilePage onSelect={handleSelectBuilding} />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="methodology" element={<MethodologyPage />} />
        <Route path="data-sources" element={<DataSourcesPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="team" element={<TeamPage />} />
        <Route path="slides" element={<SlidesPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="careers" element={<CareersPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="accuracy" element={<AccuracyPage />} />
      </Route>
      <Route path="/login" element={<AuthPage kind="login" />} />
      <Route path="/signup" element={<AuthPage kind="signup" />} />
      <Route path="/payment" element={<PaymentPage />} />
      <Route path="/report/portfolio/:id" element={<ReportPage />} />
      <Route path="/report/building/:id" element={<BuildingSheet />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppContent />
    </Router>
  );
}
