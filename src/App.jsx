import React, { Component, useState, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import './App.css'

// ==========================================
// 0. REACT ERROR BOUNDARIES (App & WebGL)
// ==========================================
class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="system-fallback-screen">
          <div className="system-fallback-card">
            <div style={{ color: '#ff2a4b', fontSize: '0.8rem', marginBottom: '0.6rem' }}>
              [ RUNTIME_FAULT // RECOVERY MODE ]
            </div>
            <h1 style={{ margin: '0 0 0.8rem 0', fontSize: '1.5rem' }}>Interface Interrupted</h1>
            <p style={{ color: '#98a2b3', fontSize: '0.85rem', lineHeight: 1.6, marginBottom: '1.4rem' }}>
              A rendering error occurred in this browser session. Reload to restore the portfolio HUD.
            </p>
            <button className="btn-hud btn-primary" onClick={() => window.location.reload()}>
              REBOOT INTERFACE ↻
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

class WebGLBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return this.props.fallback || null
    return this.props.children
  }
}

// ==========================================
// 1. DATA MODELS
// ==========================================
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/YOUR_ENDPOINT_HERE'
const GITHUB_CACHE_KEY = 'nihal_gh_stats_v1'
const GITHUB_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

const PIPELINE_LAYERS = [
  {
    id: 'L1',
    short: 'V4L2 Capture',
    tag: 'LAYER 01 // HARDWARE INTERFACE',
    title: 'V4L2 Camera Subsystem & Custom IOCTLs',
    desc: 'Direct user-space orchestration of the Linux Video4Linux2 subsystem on custom SoC hardware. Configures sensor pixel formats, exposure controls, and hardware registers via custom IOCTL bindings for deterministic frame pacing.',
    specs: [
      { k: 'SUBSYSTEM', v: 'Linux V4L2 / /dev/video*' },
      { k: 'LANGUAGE', v: 'C / C++ (User-Space)' },
      { k: 'TARGET', v: 'Custom Embedded SoC' },
      { k: 'CONTROL', v: 'Custom IOCTL Interface' }
    ]
  },
  {
    id: 'L2',
    short: 'DMA Zero-Copy',
    tag: 'LAYER 02 // MEMORY ARCHITECTURE',
    title: 'MMAP & DMA-BUF Zero-Copy Buffer Ring',
    desc: 'Eliminates redundant CPU memcpy operations between sensor capture and encoding stages. Shares physical memory handles across pipeline threads using aligned ring buffers to maintain stable throughput under continuous load.',
    specs: [
      { k: 'TRANSFER', v: 'Zero-Copy DMA / MMAP' },
      { k: 'CONCURRENCY', v: 'Lock-Free Producer/Consumer' },
      { k: 'CPU IMPACT', v: 'Minimized Copy Overhead' },
      { k: 'DIAGNOSTICS', v: 'Valgrind / GDB Verified' }
    ]
  },
  {
    id: 'L3',
    short: 'TurboJPEG & Opus',
    tag: 'LAYER 03 // MEDIA COMPRESSION',
    title: 'Real-Time SIMD Video & Low-Bitrate Audio Encoding',
    desc: 'Encodes raw YUV/RGB frames through SIMD-accelerated libjpeg-turbo alongside simultaneous Opus audio compression from ALSA capture streams, balancing bandwidth constraints against sub-frame latency.',
    specs: [
      { k: 'VIDEO CODEC', v: 'TurboJPEG (MJPEG)' },
      { k: 'AUDIO CODEC', v: 'Opus (Two-Way Ready)' },
      { k: 'AUDIO HW', v: 'ALSA Capture / Playback' },
      { k: 'RESOLUTION', v: 'Dynamic VGA / QVGA Switch' }
    ]
  },
  {
    id: 'L4',
    short: 'Live555 RTP/UDP',
    tag: 'LAYER 04 // NETWORK TRANSPORT',
    title: 'Low-Latency RTSP & Custom RTP/UDP Packetization',
    desc: 'Streams packetized video and audio payloads over raw UDP sockets and Live555 RTSP sessions. Handles session signaling, MTU-aware fragmentation, jitter mitigation, and NAT traversal for real-time delivery.',
    specs: [
      { k: 'PROTOCOLS', v: 'RTSP / RTP / Raw UDP' },
      { k: 'ENGINE', v: 'Live555 + Custom C++ Server' },
      { k: 'INSPECTION', v: 'Wireshark / tcpdump Tuned' },
      { k: 'DEPLOYMENT', v: 'Dockerized Signaling' }
    ]
  },
  {
    id: 'L5',
    short: 'Qt 6/QML + ALSA',
    tag: 'LAYER 05 // CLIENT RENDERING',
    title: 'Cross-Platform Qt/QML Viewer & Synchronized Playback',
    desc: 'Multithreaded C++ backend paired with a hardware-accelerated Qt 6/QML interface (RJNViewer). Decodes incoming streams off the UI thread and drives synchronized video rendering and ALSA/mobile audio output.',
    specs: [
      { k: 'UI STACK', v: 'Qt 6 / QML + C++ Backend' },
      { k: 'IPC', v: 'Queued Signals & Slots' },
      { k: 'PERSISTENCE', v: 'SQLite Local State' },
      { k: 'PLATFORMS', v: 'Linux Desktop & Android' }
    ]
  }
]

const PROJECTS = [
  {
    id: 'v4l2-zerocopy',
    code: '#SYS-01',
    filter: 'Embedded & SoC',
    title: 'Zero-Copy V4L2 Video Capture Pipeline',
    category: 'Linux Kernel & SoC',
    tech: ['C', 'C++', 'Embedded Linux', 'V4L2', 'Custom IOCTL', 'DMA Zero-Copy', 'Multithreading'],
    description: 'Designed a zero-copy video capture path interfacing with the V4L2 subsystem using memory-mapped and DMA buffer sharing to eliminate redundant copies between capture and encode stages.',
    metrics: 'Eliminated CPU frame-copy overhead across long-duration SoC capture runs.'
  },
  {
    id: 'rt-multimedia',
    code: '#SYS-02',
    filter: 'Streaming',
    title: 'Real-Time Multimedia Streaming Server',
    category: 'Network & Compression',
    tech: ['C++', 'Live555', 'RTP/UDP', 'RTSP', 'TurboJPEG', 'Opus', 'Sockets', 'Docker'],
    description: 'End-to-end low-latency audio-video streaming server on a custom SoC platform delivering compressed TurboJPEG video and two-way Opus audio over RTP/UDP to RTSP and custom clients.',
    metrics: 'Full session management, dynamic resolution switching, and A/V sync optimization.'
  },
  {
    id: 'qt-qml-client',
    code: '#SYS-03',
    filter: 'Qt & Desktop',
    title: 'Qt/QML Real-Time Streaming Client & RJNViewer',
    category: 'Cross-Platform UI & Media',
    tech: ['C++', 'Qt 6', 'QML', 'Signals & Slots', 'RTP/UDP', 'ALSA', 'SQLite'],
    description: 'Cross-platform client application with a multithreaded C++ backend and Qt/QML frontend to receive, decode, and render live streams with synchronized audio playback and device sharing.',
    metrics: 'Threaded non-blocking rendering & responsive real-time stream control.'
  },
  {
    id: 'savevault',
    code: '#SYS-04',
    filter: 'Qt & Desktop',
    title: 'SaveVault Game & Security Manager',
    category: 'Desktop Systems',
    tech: ['C++', 'Qt 6', 'QML', 'CMake', 'SQLite'],
    description: 'Native desktop vault and save-backup application engineered with C++ and Qt 6/QML featuring structured local SQLite persistence, authentication workflows, and fast backup automation.',
    metrics: 'Zero-dependency local SQLite storage with hardware-accelerated QML UI.'
  },
  {
    id: 'compassly',
    code: '#SYS-05',
    filter: 'Web & AI',
    title: 'Compassly AI Trip Planner',
    category: 'Full-Stack Web & AI',
    tech: ['Java', 'Spring Boot', 'MongoDB', 'React', 'Tailwind CSS', 'Gemini API'],
    description: 'Full-stack smart travel itinerary generator built during PG-DAC at CDAC featuring RESTful Java microservices, dynamic route planning, and generative AI recommendations.',
    metrics: 'End-to-end Spring Boot + React architecture with live Gemini API integration.'
  }
]

const FILTER_CATEGORIES = ['All', 'Embedded & SoC', 'Streaming', 'Qt & Desktop', 'Web & AI']

const SKILL_TREES = {
  systems: {
    name: 'CORE SYSTEMS // C++ & EMBEDDED LINUX',
    color: '#ff2a4b',
    loadoutBonus: '+40% Low-Level Execution Speed & Memory Safety',
    nodes: [
      { id: 'cpp', name: 'C / C++', rank: '5/5 ★', desc: 'HackerRank 5-Star Gold rating. Heavy production use in embedded SoC apps, STL, and real-time pipelines.' },
      { id: 'linux', name: 'Embedded Linux & SoC', rank: '5/5', desc: 'Application-layer embedded development, custom SoC bring-up, and hardware-software validation.' },
      { id: 'mt', name: 'Multithreading & IPC', rank: '5/5', desc: 'Thread synchronization, lock-free queues, and inter-process communication for real-time A/V pipelines.' },
      { id: 'mem', name: 'Memory Management', rank: '5/5', desc: 'Custom buffer lifecycles, zero-copy DMA architectures, alignment safety, and leak elimination.' },
      { id: 'dsa', name: 'DSA & OOPS', rank: '4/5', desc: 'Object-oriented system architecture, design patterns, and algorithmic problem solving.' }
    ]
  },
  multimedia: {
    name: 'STREAMING // MEDIA & NETWORK PROTOCOLS',
    color: '#00f0ff',
    loadoutBonus: '+35% Network Throughput & Sub-Frame Latency',
    nodes: [
      { id: 'v4l2', name: 'V4L2 & Custom IOCTLs', rank: '5/5', desc: 'Direct camera driver interaction, memory-mapped buffers, and DMA zero-copy capture pipelines.' },
      { id: 'rtp', name: 'Live555 / RTP / UDP / RTSP', rank: '5/5', desc: 'Custom packetization, session management, and ultra-low-latency network transport.' },
      { id: 'codecs', name: 'TurboJPEG & Opus', rank: '5/5', desc: 'Real-time video frame compression and low-bitrate synchronized audio encoding.' },
      { id: 'alsa', name: 'ALSA Audio Subsystem', rank: '4/5', desc: 'Linux hardware audio capture and playback integration with A/V sync.' },
      { id: 'sockets', name: 'Socket Programming', rank: '4/5', desc: 'Raw UDP/TCP network sockets, endpoint discovery, and stream routing.' }
    ]
  },
  interface: {
    name: 'INTERFACE // UI, FULL-STACK & DB',
    color: '#00ff9d',
    loadoutBonus: '+30% Cross-Platform UI Responsiveness',
    nodes: [
      { id: 'qt', name: 'Qt 6 & QML', rank: '5/5', desc: 'Hardware-accelerated UI interfaces coupled with high-performance C++ backends.' },
      { id: 'signals', name: 'Signals, Slots & Qt Widgets', rank: '5/5', desc: 'Event-driven cross-thread communication between media decoders and UI layers.' },
      { id: 'java', name: 'Java & Spring Boot', rank: '4/5 ★', desc: 'HackerRank 4-Star rating. Full-stack enterprise backend services and REST APIs.' },
      { id: 'sql', name: 'SQL (MySQL / SQLite / Oracle)', rank: '4/5 ★', desc: 'HackerRank 4-Star rating. Relational schema design and optimized queries.' },
      { id: 'web', name: 'React, JS & Three.js', rank: '4/5', desc: 'Interactive 3D web interfaces, WebGL shaders/meshes, and modern frontend state management.' }
    ]
  },
  tooling: {
    name: 'TACTICAL TOOLS // DEBUGGING & BUILD',
    color: '#ffcc00',
    loadoutBonus: '+50% Root-Cause Detection & Profiling Precision',
    nodes: [
      { id: 'gdb', name: 'GDB & Valgrind', rank: '5/5', desc: 'Crash dump analysis, ARM64 alignment debugging, memory leak detection, and race condition tracing.' },
      { id: 'wireshark', name: 'Wireshark, tcpdump & strace', rank: '5/5', desc: 'Deep RTP/UDP packet inspection, network jitter analysis, and Linux syscall tracing.' },
      { id: 'cmake', name: 'CMake, Make & GCC', rank: '5/5', desc: 'Cross-compilation toolchains and automated build systems for Linux & Windows.' },
      { id: 'ffmpeg', name: 'FFmpeg, GStreamer & Docker', rank: '4/5', desc: 'Stream validation, containerized services, and media pipeline benchmarking.' },
      { id: 'git', name: 'Git, GitHub & GitLab', rank: '5/5', desc: 'Version control, code reviews, unit/integration testing, and Agile workflows.' }
    ]
  }
}

// ==========================================
// 2. PROCEDURAL THREE.JS COMPONENTS
// ==========================================
function WireframeTerrain({ mouseRef }) {
  const meshRef = useRef()
  const basePosRef = useRef(null)

  useFrame((state) => {
    if (!meshRef.current) return
    const geo = meshRef.current.geometry
    const pos = geo.attributes.position

    if (!basePosRef.current) {
      basePosRef.current = new Float32Array(pos.array)
    }

    const t = state.clock.getElapsedTime() * 0.65
    for (let i = 0; i < pos.count; i++) {
      const x = basePosRef.current[i * 3]
      const y = basePosRef.current[i * 3 + 1]
      const z = Math.sin(x * 0.42 + t) * 0.32 + Math.cos(y * 0.42 + t * 0.8) * 0.32
      pos.setZ(i, z)
    }
    pos.needsUpdate = true

    const targetRotX = -Math.PI / 2.55 + mouseRef.current.y * 0.06
    const targetRotZ = mouseRef.current.x * 0.08
    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetRotX, 0.04)
    meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, targetRotZ, 0.04)
  })

  return (
    <mesh ref={meshRef} position={[0, -2.3, -3.5]} rotation={[-Math.PI / 2.55, 0, 0]}>
      <planeGeometry args={[28, 18, 42, 26]} />
      <meshBasicMaterial color="#ff2a4b" wireframe transparent opacity={0.14} />
    </mesh>
  )
}

function HolographicCore() {
  const outerRef = useRef()
  const innerRef = useRef()
  const ringRef = useRef()

  useFrame((_, delta) => {
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 0.38
      outerRef.current.rotation.x += delta * 0.14
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.65
      innerRef.current.rotation.z += delta * 0.25
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.45
      ringRef.current.rotation.x = Math.PI / 3
    }
  })

  return (
    <group>
      <mesh ref={outerRef}>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshBasicMaterial color="#ff2a4b" wireframe transparent opacity={0.58} />
      </mesh>
      <mesh ref={innerRef}>
        <octahedronGeometry args={[0.72, 0]} />
        <meshBasicMaterial color="#00f0ff" wireframe transparent opacity={0.9} />
      </mesh>
      <mesh ref={ringRef}>
        <torusGeometry args={[1.75, 0.018, 8, 48]} />
        <meshBasicMaterial color="#00f0ff" transparent opacity={0.45} />
      </mesh>
    </group>
  )
}

// ==========================================
// 3. CUSTOM 404 & FAST BOOT OVERLAY
// ==========================================
function NotFoundScreen({ onReturnHome }) {
  return (
    <div className="system-fallback-screen">
      <div className="system-fallback-card">
        <div style={{ color: '#ff2a4b', fontSize: '0.8rem', letterSpacing: '1.5px', marginBottom: '0.6rem' }}>
          [ ERROR 404 // SECTOR NOT FOUND ]
        </div>
        <h1 style={{ margin: '0 0 0.75rem 0', fontSize: '1.8rem' }}>Route Unavailable</h1>
        <p style={{ color: '#98a2b3', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
          The requested path <code style={{ color: '#00f0ff' }}>{window.location.pathname}</code> does not exist on NIHAL_OS.
        </p>
        <button className="btn-hud btn-primary" onClick={onReturnHome}>
          RETURN TO MAIN HUD →
        </button>
      </div>
    </div>
  )
}

function TacticalBoot() {
  const [phase, setPhase] = useState('visible')

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('fading'), 950)
    const t2 = setTimeout(() => setPhase('done'), 1500)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div
      className="boot-overlay"
      style={{
        opacity: phase === 'fading' ? 0 : 1,
        pointerEvents: phase === 'fading' ? 'none' : 'auto'
      }}
    >
      <div style={{ width: '90%', maxWidth: '460px' }}>
        <div style={{ color: '#ff2a4b', fontWeight: 700, letterSpacing: '2px', marginBottom: '12px' }}>
          [ NIHAL_OS // TACTICAL HUD v3.1 ]
        </div>
        <div style={{ fontSize: '0.82rem', color: '#98a2b3', lineHeight: 1.8 }}>
          <div>&gt; INIT V4L2 ZERO-COPY PIPELINE... <span style={{ color: '#00f0ff' }}>[ OK ]</span></div>
          <div>&gt; VERIFYING CSP &amp; SECURITY HEADERS... <span style={{ color: '#00f0ff' }}>[ OK ]</span></div>
          <div>&gt; MOUNTING PROCEDURAL WEBGL ENGINE... <span style={{ color: '#00f0ff' }}>[ OK ]</span></div>
        </div>
      </div>
    </div>
  )
}

// ==========================================
// 4. MAIN PORTFOLIO VIEW
// ==========================================
function PortfolioHUD() {
  const [isNotFound, setIsNotFound] = useState(
    () => window.location.pathname !== '/' && window.location.pathname !== '/index.html'
  )
  const [activeLayer, setActiveLayer] = useState(PIPELINE_LAYERS[0])
  const [activeFilter, setActiveFilter] = useState('All')
  const [activeBranch, setActiveBranch] = useState('systems')
  const [selectedSkill, setSelectedSkill] = useState(SKILL_TREES.systems.nodes[0])
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [imgFailed, setImgFailed] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [githubStats, setGithubStats] = useState({ repos: '--', followers: '--', status: 'SYNCING...' })

  // Contact form state (validated AJAX + honeypot + cooldown)
  const [formData, setFormData] = useState({ name: '', email: '', message: '', _gotcha: '' })
  const [formStatus, setFormStatus] = useState({ type: '', text: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [lastSentAt, setLastSentAt] = useState(0)

  const mouseRef = useRef({ x: 0, y: 0 })
  const toastTimerRef = useRef(null)

  const triggerToast = (msg) => {
    setToastMsg(msg)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800)
  }

  const playHover = () => {
    if (!soundEnabled) return
    new Audio('/hover.mp3').play().catch(() => {})
  }

  const playClick = () => {
    if (!soundEnabled) return
    new Audio('/click.mp3').play().catch(() => {})
  }

  // Track mouse for 3D terrain parallax
  useEffect(() => {
    const onMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  // Cached GitHub telemetry with 5s AbortController timeout
  useEffect(() => {
    try {
      const cachedRaw = localStorage.getItem(GITHUB_CACHE_KEY)
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw)
        if (Date.now() - cached.savedAt < GITHUB_CACHE_TTL_MS) {
          setGithubStats({ repos: cached.repos, followers: cached.followers, status: 'CACHED_OK' })
          return
        }
      }
    } catch {
      // Ignore storage restrictions
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    fetch('https://api.github.com/users/NihalBambale11', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP_' + res.status)
        return res.json()
      })
      .then((data) => {
        if (typeof data.public_repos === 'number') {
          const payload = { repos: data.public_repos, followers: data.followers, savedAt: Date.now() }
          try {
            localStorage.setItem(GITHUB_CACHE_KEY, JSON.stringify(payload))
          } catch {
            // Ignore storage quota errors
          }
          setGithubStats({ repos: payload.repos, followers: payload.followers, status: 'UPLINK_STABLE' })
        } else {
          setGithubStats({ repos: '15+', followers: '--', status: 'RATE_LIMITED' })
        }
      })
      .catch(() => setGithubStats({ repos: '--', followers: '--', status: 'OFFLINE_FALLBACK' }))
      .finally(() => clearTimeout(timeoutId))

    return () => {
      clearTimeout(timeoutId)
      controller.abort()
    }
  }, [])

  // Secret Konami Code Easter Egg
  useEffect(() => {
    const secretCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'b', 'a']
    let history = []
    let matrixActive = false

    const handleKeyDown = (e) => {
      history.push(e.key)
      history = history.slice(-8)
      if (JSON.stringify(history) === JSON.stringify(secretCode)) {
        matrixActive = !matrixActive
        document.body.style.filter = matrixActive ? 'hue-rotate(115deg) saturate(1.45)' : 'none'
        triggerToast(matrixActive ? '[ SYSTEM OVERRIDE ] MATRIX MODE ENGAGED' : '[ SYSTEM RESTORED ] NOIR HUD ACTIVE')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  if (isNotFound) {
    return (
      <NotFoundScreen
        onReturnHome={() => {
          window.history.pushState({}, '', '/')
          setIsNotFound(false)
        }}
      />
    )
  }

  const copyEmail = () => {
    playClick()
    navigator.clipboard?.writeText('nihalbambale2000@gmail.com')
    triggerToast('✓ Email copied: nihalbambale2000@gmail.com')
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    playClick()
    setFormStatus({ type: '', text: '' })

    // Honeypot bot trap
    if (formData._gotcha) {
      setFormStatus({ type: 'success', text: '✓ Transmission received.' })
      return
    }

    // Client-side rate limit (30s cooldown)
    const secondsSinceLast = Math.floor((Date.now() - lastSentAt) / 1000)
    if (lastSentAt && secondsSinceLast < 30) {
      setFormStatus({ type: 'error', text: `Rate limit active: please wait ${30 - secondsSinceLast}s before sending another message.` })
      return
    }

    // Strict input validation
    const name = formData.name.trim()
    const email = formData.email.trim()
    const message = formData.message.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (name.length < 2) {
      setFormStatus({ type: 'error', text: 'Please enter a valid name (at least 2 characters).' })
      return
    }
    if (!emailRegex.test(email)) {
      setFormStatus({ type: 'error', text: 'Please enter a valid email address.' })
      return
    }
    if (message.length < 10) {
      setFormStatus({ type: 'error', text: 'Please write a short message (at least 10 characters).' })
      return
    }
    if (FORMSPREE_ENDPOINT.includes('YOUR_ENDPOINT_HERE')) {
      setFormStatus({ type: 'error', text: 'Contact endpoint not configured yet. Please email nihalbambale2000@gmail.com directly.' })
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name, email, message })
      })
      if (!res.ok) throw new Error('SUBMIT_FAILED')
      setLastSentAt(Date.now())
      setFormData({ name: '', email: '', message: '', _gotcha: '' })
      setFormStatus({ type: 'success', text: '✓ TRANSMISSION RECEIVED. Nihal will reply shortly.' })
      triggerToast('✓ Message transmitted successfully')
    } catch {
      setFormStatus({
        type: 'error',
        text: 'Network uplink failed. Please try again or copy nihalbambale2000@gmail.com below.'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const filteredProjects =
    activeFilter === 'All' ? PROJECTS : PROJECTS.filter((p) => p.filter === activeFilter)

  const currentTree = SKILL_TREES[activeBranch]

  const handleBranchSwitch = (branchKey) => {
    playClick()
    setActiveBranch(branchKey)
    setSelectedSkill(SKILL_TREES[branchKey].nodes[0])
  }

  return (
    <>
      <TacticalBoot />

      {/* FIXED PROCEDURAL 3D WIREFRAME BACKGROUND */}
      <div className="bg-webgl">
        <WebGLBoundary fallback={null}>
          <Canvas camera={{ position: [0, 1.4, 5.5], fov: 55 }} dpr={[1, 1.5]}>
            <WireframeTerrain mouseRef={mouseRef} />
            <Sparkles count={140} scale={14} size={1.2} speed={0.25} opacity={0.3} color="#00f0ff" />
            <Sparkles count={70} scale={12} size={1.6} speed={0.2} opacity={0.25} color="#ff2a4b" />
          </Canvas>
        </WebGLBoundary>
      </div>
      <div className="opart-grid" />
      <div className="hud-scanlines" />

      <div className="app-shell">
        {/* STICKY TACTICAL NAVBAR */}
        <header className="hud-nav">
          <div className="hud-nav-inner">
            <a href="#top" className="brand-mark" onClick={playClick}>
              <span className="brand-badge">NB</span>
              <span>NIHAL.</span>
            </a>

            <nav className="nav-links" aria-label="Primary Navigation">
              <a href="#pipeline" onMouseEnter={playHover} onClick={playClick}>Pipeline</a>
              <a href="#matrix" onMouseEnter={playHover} onClick={playClick}>Matrix</a>
              <a href="#loadout" onMouseEnter={playHover} onClick={playClick}>Loadout</a>
              <a href="#comms" onMouseEnter={playHover} onClick={playClick}>Quest &amp; Comms</a>
            </nav>

            <div className="nav-actions">
              <button
                className={`btn-icon ${soundEnabled ? 'active' : ''}`}
                onClick={() => setSoundEnabled((prev) => !prev)}
                aria-label="Toggle UI Sound Effects"
              >
                SFX: {soundEnabled ? 'ON' : 'OFF'}
              </button>
              <a
                href="/Nihal_Bambale.pdf"
                download="Nihal_Bambale_Resume.pdf"
                className="btn-hud btn-primary"
                onMouseEnter={playHover}
                onClick={playClick}
              >
                RESUME.PDF ↓
              </a>
            </div>
          </div>
        </header>

        <main id="top" className="container">
          {/* HERO SPLIT SECTION */}
          <section className="hero-section">
            <div className="hero-grid">
              {/* Left Column: Identity & Metrics */}
              <div className="hero-left">
                <div>
                  <div className="status-pill">
                    <span className="pulse-dot" />
                    SWE 1 @ MIRAFRA • M.TECH @ IIT PATNA
                  </div>

                  <div className="hero-kicker">// PORTFOLIO // EMBEDDED &amp; MULTIMEDIA SYSTEMS</div>
                  <h1 className="hero-name">
                    NIHAL <span>BAMBALE.</span>
                  </h1>
                  <div className="hero-role">
                    &gt; C++ Systems Engineer | V4L2 Zero-Copy, RTP/UDP Streaming &amp; Qt/QML
                  </div>
                  <p className="hero-bio">
                    Engineering low-latency audio-video streaming engines, zero-copy DMA capture pipelines,
                    and cross-platform Qt/QML applications on custom embedded Linux SoC platforms —
                    paired with graduate research in AI &amp; Data Science at IIT Patna.
                  </p>

                  <div className="hero-cta-row">
                    <a href="#pipeline" className="btn-hud btn-primary" onMouseEnter={playHover} onClick={playClick}>
                      INSPECT ARCHITECTURE →
                    </a>
                    <a href="#comms" className="btn-hud btn-ghost" onMouseEnter={playHover} onClick={playClick}>
                      INITIATE COMMS
                    </a>
                    <a
                      href="https://github.com/NihalBambale11"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-hud btn-ghost"
                      onMouseEnter={playHover}
                      onClick={playClick}
                    >
                      GITHUB ↗
                    </a>
                    <a
                      href="https://www.linkedin.com/in/YOUR_LINKEDIN"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-hud btn-ghost"
                      onMouseEnter={playHover}
                      onClick={playClick}
                    >
                      LINKEDIN ↗
                    </a>
                  </div>
                </div>

                <div className="metrics-strip">
                  <div className="metric-box">
                    <div className="metric-val">ZERO-COPY</div>
                    <div className="metric-label">V4L2 DMA Pipelines</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-val">5★ GOLD</div>
                    <div className="metric-label">HackerRank C++ Mastery</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-val">LIVE A/V</div>
                    <div className="metric-label">RTP / UDP / Opus Stack</div>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean Portrait + 3D Core + GitHub Bar */}
<aside className="telemetry-card">
                <div className="telemetry-header">
                  <span style={{ color: '#fff', fontWeight: 700 }}>ENGINEER PROFILE // HYDERABAD, IN</span>
                  <span style={{ color: '#00f0ff' }}>● ONLINE</span>
                </div>

                <div className="dossier-visual-row">
                  {/* Left: True 3:4 Vertical Portrait Frame (Zero Zoom) */}
                  <div className="profile-frame">
                    <div className="profile-img-wrap">
                      {!imgFailed ? (
                        <img
                          src="/profile.jpg"
                          alt="Nihal Bambale — Software Engineer"
                          className="profile-img"
                          onError={() => setImgFailed(true)}
                        />
                      ) : (
                        <div className="profile-fallback">
                          <strong style={{ fontSize: '1.6rem' }}>NB</strong>
                          <span style={{ fontSize: '0.65rem', marginTop: '4px' }}>PORTRAIT OFFLINE</span>
                        </div>
                      )}
                    </div>
                    <div className="profile-caption">
                      <span>NIHAL BAMBALE</span>
                      <span style={{ color: '#00f0ff' }}>SWE 1</span>
                    </div>
                  </div>

                  {/* Right: 3D Core + Compact Telemetry Specs */}
                  <div className="dossier-side-panel">
                    <div className="core-viewport">
                      <WebGLBoundary fallback={<div className="profile-fallback">SOC_CORE</div>}>
                        <Canvas camera={{ position: [0, 0, 4.3], fov: 45 }} dpr={[1, 1.5]}>
                          <HolographicCore />
                        </Canvas>
                      </WebGLBoundary>
                      <div className="core-overlay-label">SOC_CORE</div>
                      <div className="core-overlay-fps">60FPS</div>
                    </div>

                    <div className="dossier-mini-specs">
                      <div className="mini-spec-row">
                        <span>ROLE</span>
                        <strong>SWE 1 @ Mirafra</strong>
                      </div>
                      <div className="mini-spec-row">
                        <span>STACK</span>
                        <strong>C++ / Linux / Qt</strong>
                      </div>
                      <div className="mini-spec-row">
                        <span>ACADEMIA</span>
                        <strong>M.Tech IIT Patna</strong>
                      </div>
                      <div className="mini-spec-row">
                        <span>RANK</span>
                        <strong style={{ color: '#ff2a4b' }}>C++ 5★ Gold</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="github-bar">
                  <span>GITHUB: <strong style={{ color: '#00f0ff' }}>[{githubStats.status}]</strong></span>
                  <span>REPOS: <strong style={{ color: '#fff' }}>{githubStats.repos}</strong></span>
                  <span>NODES: <strong style={{ color: '#fff' }}>{githubStats.followers}</strong></span>
                </div>
              </aside>
            </div>

            {/* Full-Width 3-Column Core Capabilities Strip (Zero Empty Space) */}
            <div className="hero-modules-strip">
              <div className="module-item">
                <div className="module-code">01.EMBEDDED_LINUX</div>
                <div className="module-title">Custom SoC Multimedia Bring-Up</div>
                <div className="module-desc">V4L2 capture, DMA-BUF ring buffers &amp; ARM64 user-space C/C++ pipelines.</div>
              </div>
              <div className="module-item">
                <div className="module-code">02.NETWORK_STREAMING</div>
                <div className="module-title">Low-Latency RTP/UDP Engine</div>
                <div className="module-desc">TurboJPEG + two-way Opus streaming via Live555 &amp; custom Dockerized signaling.</div>
              </div>
              <div className="module-item">
                <div className="module-code">03.CROSS_PLATFORM_UI</div>
                <div className="module-title">Qt 6 / QML &amp; Full-Stack Systems</div>
                <div className="module-desc">Multithreaded C++ clients (RJNViewer, SaveVault) &amp; Spring Boot / React apps.</div>
              </div>
            </div>
          </section>

          {/* SECTION 01: INTERACTIVE 5-LAYER A/V PIPELINE INSPECTOR */}
          <section id="pipeline" className="hud-section">
            <div className="section-meta">
              <span>// 01.00 SEC_ARCHITECTURE</span>
              <span>INDEX [01 / 04]</span>
            </div>
            <h2 className="section-title">Flagship 5-Layer Embedded A/V Pipeline</h2>
            <p className="section-subtitle">
              Production architecture built for real-time camera capture, zero-copy memory handling,
              low-latency network streaming, and cross-platform playback. Select any stage below to inspect implementation specs.
            </p>

            <div className="pipeline-shell">
              <div className="pipeline-tabs">
                {PIPELINE_LAYERS.map((layer) => {
                  const isActive = activeLayer.id === layer.id
                  return (
                    <button
                      key={layer.id}
                      className={`pipeline-tab ${isActive ? 'active' : ''}`}
                      onMouseEnter={playHover}
                      onClick={() => {
                        playClick()
                        setActiveLayer(layer)
                      }}
                    >
                      <span className="pipeline-tab-num">{layer.id}</span>
                      <span className="pipeline-tab-name">{layer.short}</span>
                    </button>
                  )
                })}
              </div>

              <div className="pipeline-detail">
                <div>
                  <div className="pipeline-layer-tag">{activeLayer.tag}</div>
                  <h3>{activeLayer.title}</h3>
                  <p>{activeLayer.desc}</p>
                </div>

                <div className="pipeline-specs">
                  {activeLayer.specs.map((s) => (
                    <div key={s.k} className="spec-row">
                      <span>{s.k}</span>
                      <span>{s.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 02: FILTERABLE SYSTEMS MATRIX */}
          <section id="matrix" className="hud-section">
            <div className="section-meta">
              <span>// 02.00 SEC_DEPLOYMENTS</span>
              <span>INDEX [02 / 04]</span>
            </div>
            <h2 className="section-title">The Systems Matrix</h2>
            <p className="section-subtitle">
              Filterable index of embedded Linux multimedia engines, Qt/QML desktop &amp; mobile clients, and full-stack builds.
            </p>

            <div className="filter-bar">
              {FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={`filter-pill ${activeFilter === cat ? 'active' : ''}`}
                  onMouseEnter={playHover}
                  onClick={() => {
                    playClick()
                    setActiveFilter(cat)
                  }}
                >
                  {cat} {cat === 'All' ? `(${PROJECTS.length})` : ''}
                </button>
              ))}
            </div>

            <div className="matrix-grid">
              {filteredProjects.length === 0 ? (
                <div className="empty-state-box">
                  <div>[ NO DEPLOYMENTS FOUND IN THIS CATEGORY ]</div>
                  <button
                    className="btn-hud btn-ghost"
                    style={{ marginTop: '1rem' }}
                    onClick={() => setActiveFilter('All')}
                  >
                    RESET FILTER
                  </button>
                </div>
              ) : (
                filteredProjects.map((proj) => (
                  <article key={proj.id} className="sys-card" onMouseEnter={playHover}>
                    <div>
                      <div className="sys-card-top">
                        <span className="sys-cat">{proj.category}</span>
                        <span className="sys-code">{proj.code}</span>
                      </div>
                      <h3>{proj.title}</h3>
                      <p>{proj.description}</p>
                      <div className="sys-metric">⚡ {proj.metrics}</div>
                    </div>
                    <div className="tag-row">
                      {proj.tech.map((t) => (
                        <span key={t} className="tech-tag">{t}</span>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          {/* SECTION 03: SKILL TREE & TECH LOADOUT */}
          <section id="loadout" className="hud-section">
            <div className="section-meta">
              <span>// 03.00 SEC_LOADOUT</span>
              <span>INDEX [03 / 04]</span>
            </div>
            <h2 className="section-title">Skill Tree &amp; Tech Loadout</h2>
            <p className="section-subtitle">
              Select a specialization branch and inspect individual modules. Verified HackerRank ratings: C++ (5★ Gold), Java (4★), SQL (4★).
            </p>

            <div className="branch-tabs">
              {Object.entries(SKILL_TREES).map(([key, branch]) => {
                const isSelected = activeBranch === key
                return (
                  <button
                    key={key}
                    className="branch-btn"
                    onMouseEnter={playHover}
                    onClick={() => handleBranchSwitch(key)}
                    style={{
                      borderColor: isSelected ? branch.color : 'rgba(255,255,255,0.09)',
                      background: isSelected ? `${branch.color}18` : 'rgba(13, 15, 20, 0.86)'
                    }}
                  >
                    <div style={{ color: isSelected ? branch.color : '#fff', fontWeight: 700, fontSize: '0.8rem' }}>
                      ◆ {branch.name.split('//')[0]}
                    </div>
                    <div style={{ color: '#98a2b3', fontSize: '0.68rem', marginTop: '4px' }}>
                      {branch.name.split('//')[1]}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="loadout-grid">
              <div className="skill-nodes-col">
                {currentTree.nodes.map((node, i) => {
                  const isSelected = selectedSkill.id === node.id
                  return (
                    <div
                      key={node.id}
                      className="skill-row"
                      role="button"
                      tabIndex={0}
                      onMouseEnter={playHover}
                      onClick={() => {
                        playClick()
                        setSelectedSkill(node)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          playClick()
                          setSelectedSkill(node)
                        }
                      }}
                      style={{
                        borderColor: isSelected ? currentTree.color : 'rgba(255,255,255,0.09)',
                        background: isSelected ? `${currentTree.color}18` : 'rgba(13, 15, 20, 0.86)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            border: `1.5px solid ${currentTree.color}`,
                            color: currentTree.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72rem',
                            fontWeight: 700
                          }}
                        >
                          0{i + 1}
                        </span>
                        <span style={{ fontWeight: 700, color: '#fff', fontSize: '0.94rem' }}>{node.name}</span>
                      </div>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.75rem',
                          color: currentTree.color,
                          border: `1px solid ${currentTree.color}`,
                          padding: '2px 8px',
                          borderRadius: '3px'
                        }}
                      >
                        LVL {node.rank}
                      </span>
                    </div>
                  )
                })}
              </div>

              <div
                className="skill-inspector"
                style={{
                  border: `1px solid ${currentTree.color}`,
                  boxShadow: `inset 0 0 30px ${currentTree.color}15`
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: currentTree.color, letterSpacing: '1.2px' }}>
                  [ SKILL_INSPECTOR // ACTIVE_NODE ]
                </div>
                <h3 style={{ margin: '0.6rem 0 0.35rem 0', fontSize: '1.45rem', color: '#fff' }}>
                  {selectedSkill.name}
                </h3>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: currentTree.color, marginBottom: '1rem' }}>
                  Mastery Rank: {selectedSkill.rank}
                </div>
                <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.65, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
                  {selectedSkill.desc}
                </p>
                <div
                  style={{
                    marginTop: '1.3rem',
                    padding: '0.85rem 1rem',
                    background: `${currentTree.color}14`,
                    borderLeft: `3px solid ${currentTree.color}`,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.76rem',
                    color: '#e2e8f0'
                  }}
                >
                  <strong>PASSIVE LOADOUT BONUS:</strong>
                  <div style={{ marginTop: '4px' }}>{currentTree.loadoutBonus}</div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 04: QUEST LOG & DIRECT COMMS */}
          <section id="comms" className="hud-section">
            <div className="section-meta">
              <span>// 04.00 SEC_QUEST_AND_COMMS</span>
              <span>INDEX [04 / 04]</span>
            </div>
            <h2 className="section-title">Quest Log &amp; Direct Dispatch</h2>
            <p className="section-subtitle">
              Production track record, academic foundation, and direct communication uplink.
            </p>

            <div className="dossier-split">
              {/* Career & Education */}
              <div className="timeline-card">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#ff2a4b', marginBottom: '1.25rem', letterSpacing: '1px' }}>
                  ◆ ACTIVE QUEST &amp; ACADEMIA
                </div>

                <div className="timeline-block">
                  <div className="timeline-date">SEPT 2024 – PRESENT // HYDERABAD, INDIA</div>
                  <h4>Software Engineer 1 — Mirafra Technologies</h4>
                  <ul>
                    <li>Engineered real-time A/V streaming applications using Live555, RTP/UDP, TurboJPEG &amp; Opus on custom SoC hardware.</li>
                    <li>Implemented V4L2 zero-copy DMA capture pipelines via custom IOCTLs to eliminate CPU frame-copy overhead.</li>
                    <li>Built cross-platform C++ and Qt 6/QML streaming clients with synchronized ALSA audio playback.</li>
                  </ul>
                </div>

                <div className="timeline-block">
                  <div className="timeline-date">2026 – PRESENT // IIT PATNA</div>
                  <h4>M.Tech in Artificial Intelligence &amp; Data Science</h4>
                  <p style={{ margin: '0.3rem 0 0 0', color: '#98a2b3', fontSize: '0.86rem' }}>
                    Focus on Algorithms, Computer Systems, Probability &amp; Statistics, and Advanced Machine Learning.
                  </p>
                </div>

                <div className="timeline-block">
                  <div className="timeline-date">2024 // CDAC PUNE</div>
                  <h4>Post Graduate Diploma in Advanced Computing (PG-DAC)</h4>
                  <p style={{ margin: '0.3rem 0 0 0', color: '#98a2b3', fontSize: '0.86rem' }}>
                    Built full-stack enterprise systems with Java, Spring Boot, React, and relational/NoSQL databases.
                  </p>
                </div>
              </div>

              {/* Hardened AJAX Comms Form + Honeypot + One-Click Copy */}
              <div className="comms-card">
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: '#00f0ff', marginBottom: '1.1rem', letterSpacing: '1px' }}>
                  ◆ TRANSMIT COMMS TO NIHAL
                </div>

                <form onSubmit={handleFormSubmit} noValidate>
                  {/* Hidden spam honeypot field */}
                  <input
                    type="text"
                    name="_gotcha"
                    value={formData._gotcha}
                    onChange={(e) => setFormData({ ...formData, _gotcha: e.target.value })}
                    style={{ display: 'none' }}
                    tabIndex={-1}
                    autoComplete="off"
                  />

                  <div className="form-field">
                    <label htmlFor="contact-name">CALLSIGN / NAME</label>
                    <input
                      id="contact-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder="e.g. Alex (Engineering Manager)"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="contact-email">EMAIL UPLINK</label>
                    <input
                      id="contact-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      placeholder="alex@company.com"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="contact-message">MESSAGE PAYLOAD</label>
                    <textarea
                      id="contact-message"
                      rows="3"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      required
                      placeholder="Let's connect regarding embedded C++, streaming, or systems roles..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-hud btn-primary"
                    style={{ width: '100%', opacity: isSubmitting ? 0.65 : 1 }}
                    disabled={isSubmitting}
                    onMouseEnter={playHover}
                  >
                    {isSubmitting ? 'TRANSMITTING...' : 'TRANSMIT DISPATCH →'}
                  </button>

                  {formStatus.text && (
                    <div className={`form-feedback ${formStatus.type}`} role="status">
                      {formStatus.text}
                    </div>
                  )}
                </form>

                <div className="direct-connect-bar">
                  <button className="btn-hud btn-ghost" onMouseEnter={playHover} onClick={copyEmail}>
                    COPY EMAIL: nihalbambale2000@gmail.com
                  </button>
                  <div style={{ display: 'flex', gap: '0.8rem', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                    <a href="https://github.com/NihalBambale11" target="_blank" rel="noopener noreferrer" style={{ color: '#fff', textDecoration: 'none' }}>
                      GITHUB ↗
                    </a>
                    <a href="https://linkedin.com/in/YOUR_LINKEDIN" target="_blank" rel="noopener noreferrer" style={{ color: '#00f0ff', textDecoration: 'none' }}>
                      LINKEDIN ↗
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="container hud-footer">
          <span>© 2026 NIHAL NARENDRA BAMBALE // NOIR &amp; CRIMSON TACTICAL HUD</span>
          <span>HINT: TRY KONAMI CODE (↑ ↑ ↓ ↓ ← → B A)</span>
        </footer>
      </div>

      {toastMsg && <div className="hud-toast" role="status">{toastMsg}</div>}
    </>
  )
}

export default function App() {
  return (
    <AppErrorBoundary>
      <PortfolioHUD />
    </AppErrorBoundary>
  )
}