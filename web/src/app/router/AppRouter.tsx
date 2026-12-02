import { Navigate, Route, Routes } from 'react-router-dom';

import GameLayout from '../layouts/GameLayout';

import ArenaPage from '../../features/arena/pages/ArenaPage';
import GameModesPage from '../../features/game-modes/pages/GameModesPage';
import HomePage from '../../features/home/pages/HomePage';
import LeaderboardPage from '../../features/leaderboard/pages/LeaderboardPage';

function AppRouter() {
  return (
    <Routes>
      <Route element={<GameLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/modes" element={<GameModesPage />} />
        <Route path="/arena/:matchId" element={<ArenaPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRouter;