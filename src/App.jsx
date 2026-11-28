import { Routes, Route } from 'react-router-dom';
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

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/actualites" element={<NewsList />} />
        <Route path="/actualites/:id" element={<NewsArticle />} />
        <Route path="/demarches/acte-naissance" element={<BirthCertificate />} />
        <Route path="/connexion" element={<Login />} />
        <Route path="/mon-espace" element={<MySpace />} />
        <Route path="/accessibilite" element={<Accessibility />} />
        <Route path="/contact" element={<LegacyContact />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
