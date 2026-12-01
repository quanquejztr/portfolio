import './GraduationLoading.css';
import { graduationCopy, readGraduationLanguage } from './graduationLanguage';

export default function GraduationLoading({ leaving = false, language = readGraduationLanguage() }) {
  return <div lang={language} className={`graduation-loading${leaving ? ' is-leaving' : ''}`} role={leaving ? undefined : 'status'} aria-hidden={leaving || undefined}>
    <p className="grad-loading-message">{graduationCopy[language].loading}</p>
  </div>;
}
