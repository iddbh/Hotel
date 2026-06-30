import { Routes, Route, Navigate } from 'react-router-dom';
import HotelChoosing from "./pages/HotelChoosing";
import LoginPage from "./pages/LoginPage";
import RegPage from "./pages/RegPage";
import OrdersPage from "./pages/OrdersPage";
import HotelDetailPage from "./pages/HotelDetailPage";
import UserProfilePage from "./pages/UserProfilePage";
import AdminHotelPage from "./pages/AdminHotelPage";
import PointShopPage from "./pages/PointShopPage";
import { useAuth } from './context/AuthContext';

// 路由守卫：未登录跳转到登录页
function ProtectedRoute({ children }) {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { isLoggedIn, profile, profileLoading } = useAuth();
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (profileLoading || !profile) return <div className="state-loading">加载中...</div>;
  return profile?.root === '1' ? children : <Navigate to="/" replace />;
}

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<HotelChoosing />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegPage />} />
      <Route path="/hotel/:hotelId" element={<HotelDetailPage />} />
      <Route path="/orders" element={
        <ProtectedRoute><OrdersPage /></ProtectedRoute>
      } />
      <Route path="/points" element={
        <ProtectedRoute><PointShopPage /></ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute><UserProfilePage /></ProtectedRoute>
      } />
      <Route path="/admin" element={
        <AdminRoute><AdminHotelPage /></AdminRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
