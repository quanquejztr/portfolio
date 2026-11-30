import './GraduationLoading.css';

export default function GraduationLoading({ leaving = false }) {
  return <div className={`graduation-loading${leaving ? ' is-leaving' : ''}`} role={leaving ? undefined : 'status'} aria-hidden={leaving || undefined}>
    <p className="grad-loading-message">Loading invitation</p>
  </div>;
}
