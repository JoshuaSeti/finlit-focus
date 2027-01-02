import { Tour } from "@/components/care/Tour";
import { IdleSignOut } from "@/components/facilitator/IdleSignOut";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Privacy from '@/pages/Privacy';
import TwinConnect from '@/pages/twin/TwinConnect';
import SignOutWall from '@/pages/twin/SignOutWall';
import SignOutProfile from '@/pages/twin/SignOutProfile';
import { TwinProject } from '@/pages/twin/TwinProject';
import { lazy, Suspense } from "react";
const AdminSkills = lazy(() => import("./pages/admin/AdminSkills"));
const AdminGreetings = lazy(() => import('./pages/admin/AdminGreetings'));
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { GlobalInstallBanner } from "@/components/layout/GlobalInstallBanner";
import { Analytics } from "@vercel/analytics/react";
import Index from "./pages/Index";
const About = lazy(() => import("./pages/About"));
const MemberWorld = lazy(() => import("./pages/MemberWorld"));
const ResourcesAndBlog = lazy(() => import("./pages/ResourcesAndBlog"));
import { NegotiationSimulator } from '@/pages/simulator/NegotiationSimulator';
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Programs = lazy(() => import("./pages/Programs"));
const ProgramApply = lazy(() => import("./pages/ProgramApply"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
import { SkillsHub } from '@/pages/skills/SkillsHub';
import { VerifyCertificate } from "./pages/VerifyCertificate";

// Auth pages
const AdminLogin = lazy(() => import("./pages/auth/AdminLogin"));
const FacilitatorLogin = lazy(() => import("./pages/auth/FacilitatorLogin"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));

// Admin pages
import { AdminLayout } from "./components/admin/AdminLayout";
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCarousel = lazy(() => import("./pages/admin/AdminCarousel"));
const AdminBlogs = lazy(() => import("./pages/admin/AdminBlogs"));
const AdminContacts = lazy(() => import("./pages/admin/AdminContacts"));
const AdminFacilitators = lazy(() => import("./pages/admin/AdminFacilitators"));
const AdminLessons = lazy(() => import("./pages/admin/AdminLessons"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminFacilitatorResources = lazy(() => import("./pages/admin/AdminFacilitatorResources"));
const AdminAccounts = lazy(() => import("./pages/admin/AdminAccounts"));
const AdminTeamMembers = lazy(() => import("./pages/admin/AdminTeamMembers"));
const AdminPrograms = lazy(() => import("./pages/admin/AdminPrograms"));
const AdminApplications = lazy(() => import("./pages/admin/AdminApplications"));
const AdminAnnouncements = lazy(() => import("./pages/admin/AdminAnnouncements"));
const AdminModules = lazy(() => import("./pages/admin/AdminModules"));
const AdminFinSources = lazy(() => import("./pages/admin/AdminFinSources"));
const AdminLearners = lazy(() => import("./pages/admin/AdminLearners"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminGrowth = lazy(() => import("./pages/admin/AdminGrowth"));
const AdminFinReview = lazy(() => import("./pages/admin/AdminFinReview"));
const AdminSendEmail = lazy(() => import("./pages/admin/AdminSendEmail"));
const AdminInbox = lazy(() => import("./pages/admin/AdminInbox"));
const AdminWhatsApp = lazy(() => import("./pages/admin/AdminWhatsApp"));

// Learner pages
const ModulesList = lazy(() => import("./pages/modules/ModulesList"));
const ModulePlayer = lazy(() => import("./pages/modules/ModulePlayer"));
const Pricing = lazy(() => import("./pages/Pricing"));
const LearnerAuth = lazy(() => import("./pages/modules/LearnerAuth"));
const Account = lazy(() => import("./pages/Account"));
const LearnerCard = lazy(() => import("./pages/LearnerCard"));
const Community = lazy(() => import("./pages/Community"));
const Write = lazy(() => import("./pages/Write"));
const AdminSubmissions = lazy(() => import("./pages/admin/AdminSubmissions"));
import { MemberTabs } from "@/components/layout/MemberTabs";
const Diagnostic = lazy(() => import("./pages/modules/Diagnostic"));

// Facilitator pages
import { FacilitatorLayout } from "./components/facilitator/FacilitatorLayout";
const FacilitatorDashboard = lazy(() => import("./pages/facilitator/FacilitatorDashboard"));
const Tools = lazy(() => import("./pages/Tools"));
const ClubRecords = lazy(() => import("./pages/facilitator/ClubRecords"));
const FacilitatorLessons = lazy(() => import("./pages/facilitator/FacilitatorLessons"));
const FacilitatorNotifications = lazy(() => import("./pages/facilitator/FacilitatorNotifications"));
const FacilitatorResources = lazy(() => import("./pages/facilitator/FacilitatorResources"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Analytics />
        <BrowserRouter>
          <ScrollToTop />
          <GlobalInstallBanner />
          <Suspense fallback={<div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/team/:slug" element={<MemberWorld />} />
            <Route path="/resources-blog" element={<ResourcesAndBlog />} />
            <Route path="/blog/:id" element={<BlogPost />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/programs/:slug" element={<ProgramApply />} />
            <Route path="/diagnostic" element={<Diagnostic />} />
            <Route path="/modules" element={<ModulesList />} />
            <Route path="/modules/:slug" element={<ModulePlayer />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/login" element={<LearnerAuth />} />
            <Route path="/account" element={<Account />} />
            <Route path="/u/:id" element={<LearnerCard />} />
            <Route path="/community" element={<Community />} />
            <Route path="/write" element={<Write />} />
            <Route path="/sandbox/*" element={<Navigate to="/modules" replace />} />
            <Route path="/learn/*" element={<Navigate to="/modules" replace />} />
            <Route path="/tools/:tool?" element={<Tools />} />
              <Route path="/contact" element={<Contact />} />
        <Route path="/verify/:id" element={<VerifyCertificate />} />
<Route path="/simulator" element={<NegotiationSimulator />} />
<Route path="/skills" element={<SkillsHub />} />
<Route path="/skills/skillshub" element={<SkillsHub />} />
<Route path="/skills/negotiation" element={<NegotiationSimulator />} />
<Route path="/sim/*" element={<Navigate to="/skills" replace />} />
            <Route path="/twin" element={<TwinProject />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/twin/connect" element={<TwinConnect />} />
            <Route path="/signouts" element={<SignOutWall />} />
            <Route path="/signouts/:id" element={<SignOutProfile />} />



            {/* Auth Routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/facilitator/login" element={<FacilitatorLogin />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="carousel" element={<AdminCarousel />} />
              <Route path="blogs" element={<AdminBlogs />} />
              <Route path="contacts" element={<AdminContacts />} />
              <Route path="facilitators" element={<AdminFacilitators />} />
              <Route path="lessons" element={<AdminLessons />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="facilitator-resources" element={<AdminFacilitatorResources />} />
              <Route path="programs" element={<AdminPrograms />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="admins" element={<AdminAccounts />} />
              <Route path="team-members" element={<AdminTeamMembers />} />
              <Route path="modules" element={<AdminModules />} />
<Route path="skills" element={<AdminSkills />} />
<Route path="greetings" element={<AdminGreetings />} />
              <Route path="fin-sources" element={<AdminFinSources />} />
              <Route path="learners" element={<AdminLearners />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="growth" element={<AdminGrowth />} />
              <Route path="submissions" element={<AdminSubmissions />} />
              <Route path="fin-review" element={<AdminFinReview />} />
              <Route path="send-email" element={<AdminSendEmail />} />
              <Route path="inbox" element={<AdminInbox />} />
              <Route path="whatsapp" element={<AdminWhatsApp />} />
            </Route>
            
            {/* Facilitator Routes */}
            <Route path="/facilitator" element={<FacilitatorLayout />}>
              <Route index element={<FacilitatorDashboard />} />
              <Route path="lessons" element={<FacilitatorLessons />} />
              <Route path="notifications" element={<FacilitatorNotifications />} />
              <Route path="resources" element={<FacilitatorResources />} />
              <Route path="club/:kind" element={<ClubRecords />} />
            </Route>
            
            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          <MemberTabs />
            <IdleSignOut />
            <Tour />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
