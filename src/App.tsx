import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LazyMotion, MotionConfig } from "motion/react";
import { Layout } from "./components/Layout";
import Home from "./pages/Home";

const EraPage = lazy(() => import("./pages/EraPage"));
const EventPage = lazy(() => import("./pages/EventPage"));
const MapPage = lazy(() => import("./pages/MapPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const SavedPage = lazy(() => import("./pages/SavedPage"));
const PracticePage = lazy(() => import("./pages/PracticePage"));
const PeoplePage = lazy(() => import("./pages/PeoplePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const motionFeatures = () => import("./motionFeatures").then((r) => r.default);
// Text review screen: only in `npm run dev` with the book text present; dropped from builds.
const ReviewPage = import.meta.env.DEV && __BOOK_TEXT__ ? lazy(() => import("./pages/ReviewPage")) : null;

export default function App() {
  return (
    // strict: a stray full <motion.*> component would pull the whole animation engine back into the main bundle
    <LazyMotion features={motionFeatures} strict>
      <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="era/:id" element={<EraPage />} />
              <Route path="e/:slug" element={<EventPage />} />
              <Route path="map" element={<MapPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="saved" element={<SavedPage />} />
              <Route path="practice" element={<PracticePage />} />
              <Route path="people" element={<PeoplePage />} />
              <Route path="book" element={<AboutPage />} />
              {ReviewPage && <Route path="review/:slug?" element={<ReviewPage />} />}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      </MotionConfig>
    </LazyMotion>
  );
}
