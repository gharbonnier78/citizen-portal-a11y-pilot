import { Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import { LocaleProvider, DEFAULT_LOCALE, isSupported } from './i18n.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import NewsList from './pages/NewsList.jsx';
import NewsArticle from './pages/NewsArticle.jsx';
import BirthCertificate from './pages/BirthCertificate.jsx';
import Login from './pages/Login.jsx';
import MySpace from './pages/MySpace.jsx';
import Accessibility from './pages/Accessibility.jsx';
import NotFound from './pages/NotFound.jsx';
import LegacyContact from './legacy/LegacyContact.jsx';

// Route segments are language-neutral (English); the language is the first segment.
function LocalisedApp() {
  const { locale } = useParams();
  const { pathname } = useLocation();
  if (!isSupported(locale)) return <Navigate to={`/${DEFAULT_LOCALE}${pathname}`} replace />;
  return (
    <LocaleProvider locale={locale}>
      <Layout>
        <Routes>
          <Route index element={<Home />} />
          <Route path="news" element={<NewsList />} />
          <Route path="news/:id" element={<NewsArticle />} />
          <Route path="services/birth-certificate" element={<BirthCertificate />} />
          <Route path="sign-in" element={<Login />} />
          <Route path="my-account" element={<MySpace />} />
          <Route path="accessibility" element={<Accessibility />} />
          <Route path="contact" element={<LegacyContact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </LocaleProvider>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={`/${DEFAULT_LOCALE}/`} replace />} />
      <Route path="/:locale/*" element={<LocalisedApp />} />
    </Routes>
  );
}
