import { Box, CircularProgress } from '@mui/material';
import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';

// Route-level code splitting: the builder (dnd-kit, immer) never loads for people filling a form.
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));
const BuilderPage = lazy(() => import('./features/builder/BuilderPage'));
const FillPage = lazy(() => import('./features/fill/FillPage'));
const ResponsesPage = lazy(() => import('./features/responses/ResponsesPage'));

const Loading = () => (
  <Box sx={{ height: '100dvh', display: 'grid', placeItems: 'center' }}>
    <CircularProgress size={28} />
  </Box>
);

const page = (node: ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

const router = createBrowserRouter([
  { path: '/', element: page(<DashboardPage />) },
  { path: '/builder/:id', element: page(<BuilderPage />) },
  { path: '/f/:id', element: page(<FillPage />) },
  { path: '/forms/:id/responses', element: page(<ResponsesPage />) },
  { path: '*', element: page(<DashboardPage />) },
]);

export function App() {
  return <RouterProvider router={router} />;
}
