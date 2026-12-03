import { createRoot } from 'react-dom/client';
import PlacementSprint from '@/pages/PlacementSprint';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing placement root');
createRoot(root).render(<PlacementSprint diagnosticHref="/get-started/" />);
