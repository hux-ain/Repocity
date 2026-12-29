import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCity, faComments, faMap, faRobot } from '@fortawesome/free-solid-svg-icons';
import { RepoSearch } from '@/components/home/RepoSearch';
import { RecentCities } from '@/components/home/RecentCities';
import { MyRepos } from '@/components/home/MyRepos';
import { ConnectGitHubBanner } from '@/components/home/ConnectGitHubBanner';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/auth/UserMenu';

const FEATURES = [
  { icon: faCity, title: '3D city', text: 'Files become buildings, folders become districts.' },
  { icon: faRobot, title: 'AI summaries', text: 'Click any building to learn what the file does.' },
  { icon: faComments, title: 'Ask the repo', text: 'Chat that reads the code before it answers.' },
  { icon: faMap, title: 'Overview', text: 'Scope, architecture and a how-it-works diagram.' },
];

export default function HomePage() {
  return (
    <main className="theme-fade relative flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="absolute right-6 top-6 flex animate-fade-in items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>

      <div className="w-full max-w-2xl text-center">
        <div
          className="mx-auto mb-6 flex h-16 w-16 animate-pop-in items-center justify-center rounded-2xl bg-accent-soft text-3xl text-accent-ink"
          aria-hidden="true"
        >
          <FontAwesomeIcon icon={faCity} />
        </div>

        <h1 className="animate-fade-up text-5xl font-bold tracking-tight text-ink">
          Repo<span className="text-accent">City</span>
        </h1>
        <p className="mt-4 animate-fade-up text-ink-2 [animation-delay:80ms]">
          Explore any GitHub repository as a 3D city. Every file is a building, every folder a district.
        </p>

        <div className="animate-fade-up [animation-delay:160ms]">
          <RepoSearch />
        </div>

        <ConnectGitHubBanner />
        <MyRepos />
        <RecentCities />

        <div className="mt-12 grid gap-3 text-left sm:grid-cols-2">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className="animate-fade-up rounded-xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-accent"
              style={{ animationDelay: `${240 + index * 70}ms` }}
            >
              <FontAwesomeIcon icon={feature.icon} className="text-accent" />
              <h2 className="mt-2 font-semibold text-ink">{feature.title}</h2>
              <p className="mt-1 text-sm text-ink-2">{feature.text}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
