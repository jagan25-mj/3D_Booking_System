import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-xl place-items-center px-4 pt-16 text-center">
      <div>
        <p className="font-display text-8xl text-white/10">404</p>
        <h1 className="font-display text-3xl uppercase">Out of bounds</h1>
        <p className="mt-2 text-slate-400">We couldn't find that page.</p>
        <Link to="/" className="glow-btn mt-6 inline-block rounded-full px-6 py-3 font-semibold">Back to the home page</Link>
      </div>
    </div>
  );
}
