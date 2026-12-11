import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { noteFor } from "../utils/notes";

export default function MainLayout() {
  const { pathname } = useLocation();
  return <div className="app-layout" data-note={noteFor(pathname)}>
    <Sidebar/>
    <main className="main-content"><Header/><div className="page-content" key={pathname}><Outlet/></div></main>
  </div>;
}
