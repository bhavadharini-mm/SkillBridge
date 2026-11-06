import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Home from "./pages/home";
import Login from "./pages/login";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import Register from "./pages/register";
import FreelancerDashboard from "./pages/freelancerdashboard";
import ClientDashboard from "./pages/clientdashboard";
import FreelancerProfile from "./pages/FreelancerProfile";
import ExploreProjects from "./pages/exploreprojects";
import SavedProjects from "./pages/SavedProjects";
import PostProject from "./pages/PostProject";
import AdminDashboard from "./pages/AdminDashboard";
import KycVerification from "./pages/KycVerification";
import ViewFreelancerProfile from "./pages/ViewFreelancerProfile";
import ProjectWorkspace from "./pages/ProjectWorkspace";

import PaymentCheckout from "./pages/PaymentCheckout";
import PaymentSuccess from "./pages/PaymentSuccess";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route
  path="/forgot-password"
  element={<ForgotPassword />}
/>
<Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />
        <Route path="/freelancer" element={<FreelancerDashboard />} />
        <Route path="/client" element={<ClientDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/kyc" element={<KycVerification />} />
        <Route path="/post-project" element={<PostProject />} />
        <Route path="/workspace/:projectId" element={<ProjectWorkspace />} />
        <Route path="/workspace/:projectId" element={<ProjectWorkspace />} />

<Route
  path="/checkout/:projectId"
  element={<PaymentCheckout />}
/>

<Route
  path="/payment-success/:projectId"
  element={<PaymentSuccess />}
/>
        <Route path="/profile" element={<FreelancerProfile />} />
        <Route path="/explore" element={<ExploreProjects />} />
        <Route
  path="/saved-projects"
  element={<SavedProjects />}
/><Route
  path="/view-freelancer"
  element={<ViewFreelancerProfile />}
/>
      </Routes>
    </BrowserRouter>
   
  );
  
}


export default App;