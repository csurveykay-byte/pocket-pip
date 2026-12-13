import { useNav } from './kit';

export function PlaceScreen(_props: any) {
  const nav = useNav();
  return (
    <div className="screen" style={{ padding: 80, textAlign: 'center' }}>
      <h1 className="h1">PlaceScreen</h1>
      <button className="btn" onClick={nav.back}>Back</button>
    </div>
  );
}
