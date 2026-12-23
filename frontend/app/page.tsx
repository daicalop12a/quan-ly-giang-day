import HomeDashboard from './components/home-dashboard';
// Màn hình chờ xác minh phiên từ Express trước khi hiện dữ liệu riêng.
export const instant = false;
export default function Page() { return <HomeDashboard />; }
