import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Predictor from "./pages/Predictor";
import PriceChart from "./pages/PriceChart";
import Calendar from "./pages/Calendar";
import Backtesting from "./pages/Backtesting";
import Sector from "./pages/Sector";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/"            element={<Home />} />
        <Route path="/predict"     element={<Predictor />} />
        <Route path="/chart"       element={<PriceChart />} />
        <Route path="/calendar"    element={<Calendar />} />
        <Route path="/backtesting" element={<Backtesting />} />
        <Route path="/sector"      element={<Sector />} />
      </Routes>
    </Layout>
  );
}
