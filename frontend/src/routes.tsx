import { HappyBirthdayMom, Home, AboutMe, Projects, Contact, Canvas, Mom} from "./pages";

export const routes = [
  {path: "/", element: <Home /> },
  {path: "/happybirthdaymom", element: <HappyBirthdayMom /> },
  {path: "/about-me", element: <AboutMe /> },
  {path: "/projects", element: <Projects /> },
  { path: "/projects/:projectPath", element: <Projects />},
  { path: "/contact", element: <Contact />},
  { path: "/canvas", element: <Canvas />},
  { path: "/mom", element: <Mom />},
];