import Link from 'next/link';
import { DarkVeil } from './components/DarkVeil';

export default function HomePage() {
  return (
    <main className="login-screen landing-screen compact-landing">
      <div className="darkveil-layer"><DarkVeil hueShift={0} noiseIntensity={0} scanlineIntensity={0} speed={0.5} scanlineFrequency={0} warpAmount={0} resolutionScale={1} /></div>
      <header className="hero-nav">
        <Link href="/" className="hero-logo"><span>&gt;_</span><b>ohmygit</b></Link>
        <nav><a href="#features">Features</a><Link href="/play">直接试玩</Link><Link href="/admin">管理后台</Link><Link className="hero-signin" href="/login">登录 / 注册</Link></nav>
      </header>
      <section className="hero-layout">
        <div className="hero-copy hero-intro-panel">
          <div className="hero-kicker">&gt;_ Learn Git. Level Up.</div>
          <h1>Master Git.<br /><span>One Command</span> at a Time.</h1>
          <p>互动式 Git 学习平台：故事关卡、真实终端、文件编辑器和提交图都在浏览器里完成。</p>
          <div className="hero-course-grid">
            <article><b>01</b><span>基础到协作</span><small>init / branch / merge / remote</small></article>
            <article><b>02</b><span>冲突与历史</span><small>conflict / stash / tag / cherry-pick</small></article>
            <article><b>03</b><span>发布与侦测</span><small>release / rebase / bisect / objects</small></article>
          </div>
          <div className="hero-cta-row"><Link href="/login" className="hero-secondary-button primary">登录 / 注册保存进度</Link><Link href="/play" className="hero-secondary-button">免登录试玩</Link></div>
          <div className="hero-note">本地账号注册后，一人对应一份独立进度并自动保存到 Cloudflare 云端。</div>
        </div>
        <div className="hero-terminal-card" aria-hidden="true">
          <div className="hero-window-dots"><i /><i /><i /></div>
          <pre>{`$ ohmygit start
Loading your journey...

├─● Introduction
├─○ Basic Workflow
├─○ Conflict & Stash
├─○ Release Train
├─○ Rebase
├─○ Bisect & Reflog
├─○ Objects
└─○ Collaboration

        /\_/\\
       ( o.o )
        > ^ <`}</pre>
        </div>
      </section>
      <section className="hero-features" id="features">
        <article><b>&gt;_</b><div><h3>Interactive</h3><p>真实 Git 命令练习。</p></div></article>
        <article><b>⌘</b><div><h3>Scenarios</h3><p>项目情景理解分支与修复。</p></div></article>
        <article><b>⚡</b><div><h3>Feedback</h3><p>即时检查任务和提交图。</p></div></article>
        <article><b>♜</b><div><h3>Progress</h3><p>云端保存学习记录。</p></div></article>
      </section>
    </main>
  );
}
