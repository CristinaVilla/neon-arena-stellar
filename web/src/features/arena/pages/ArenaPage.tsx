import { useParams } from 'react-router-dom';

function ArenaPage() {
  const { matchId } = useParams<{ matchId: string }>();

  return (
    <main>
      <h1>NEON ARENA</h1>
      <p>Match: {matchId}</p>
    </main>
  );
}

export default ArenaPage;