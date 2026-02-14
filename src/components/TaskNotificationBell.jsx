import { useEffect, useMemo, useState, useRef } from 'react'

// Simple notification bell with dropdown + sound on new notifications.
// Expected props:
// - notifications: [{ id, message, createdAt, read }]
// - onMarkAllRead: () => void
// - onClearAll?: () => void
function TaskNotificationBell({ notifications = [], onMarkAllRead, onClearAll }) {
    const [open, setOpen] = useState(false)
    const playedSoundForRef = useRef(new Set())

    // Generate a simple notification beep sound using Web Audio API
    const playNotificationSound = () => {
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)()
            const oscillator = audioContext.createOscillator()
            const gainNode = audioContext.createGain()

            oscillator.connect(gainNode)
            gainNode.connect(audioContext.destination)

            // Pleasant notification tone (two-tone chime)
            oscillator.frequency.value = 800
            oscillator.type = 'sine'

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)

            oscillator.start(audioContext.currentTime)
            oscillator.stop(audioContext.currentTime + 0.15)

            // Second tone for a chime effect
            setTimeout(() => {
                try {
                    const osc2 = audioContext.createOscillator()
                    const gain2 = audioContext.createGain()
                    osc2.connect(gain2)
                    gain2.connect(audioContext.destination)
                    osc2.frequency.value = 1000
                    osc2.type = 'sine'
                    gain2.gain.setValueAtTime(0.3, audioContext.currentTime)
                    gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15)
                    osc2.start(audioContext.currentTime)
                    osc2.stop(audioContext.currentTime + 0.15)
                } catch {
                    // Ignore second tone errors
                }
            }, 150)
        } catch (err) {
            console.warn('Could not play notification sound:', err)
        }
    }

    const unreadCount = useMemo(
        () => notifications.filter((n) => !n.read).length,
        [notifications]
    )

    // Play sound when a new notification is added (only once per notification).
    useEffect(() => {
        if (notifications.length === 0) return
        // Only play when the latest notification is unread and we haven't played for it yet
        const latest = notifications[0]
        if (latest && !latest.read && !playedSoundForRef.current.has(latest.id)) {
            playNotificationSound()
            playedSoundForRef.current.add(latest.id)
        }
    }, [notifications])

    const toggleOpen = () => {
        const next = !open
        setOpen(next)
        if (next && typeof onMarkAllRead === 'function') {
            onMarkAllRead()
        }
    }

    return (
        <div style={{ position: 'relative' }}>
            <button
                type="button"
                onClick={toggleOpen}
                style={{
                    position: 'relative',
                    width: 40,
                    height: 40,
                    borderRadius: '999px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-elevated)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                }}
                title="Task notifications"
            >
                <i className="fas fa-bell" />
                {unreadCount > 0 && (
                    <span
                        style={{
                            position: 'absolute',
                            top: -4,
                            right: -4,
                            minWidth: 18,
                            height: 18,
                            borderRadius: 999,
                            background: 'var(--neon-red)',
                            color: '#000',
                            fontSize: 11,
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 0 12px rgba(255,0,120,0.7)',
                        }}
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div
                    style={{
                        position: 'absolute',
                        top: 48,
                        right: 0,
                        width: 320,
                        maxHeight: 380,
                        overflowY: 'auto',
                        background: '#1a1a2e',
                        borderRadius: 12,
                        border: '1px solid var(--border-subtle)',
                        boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
                        zIndex: 20,
                    }}
                >
                    <div
                        style={{
                            padding: '10px 14px',
                            borderBottom: '1px solid var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                        }}
                    >
                        <div style={{ fontSize: 13, fontWeight: 600 }}>Task Notifications</div>
                        {typeof onClearAll === 'function' && notifications.length > 0 && (
                            <button
                                type="button"
                                onClick={onClearAll}
                                style={{
                                    border: 'none',
                                    background: 'transparent',
                                    color: 'var(--text-dim)',
                                    fontSize: 11,
                                    cursor: 'pointer',
                                }}
                            >
                                Clear all
                            </button>
                        )}
                    </div>
                    <div style={{ padding: '8px 0' }}>
                        {notifications.length === 0 ? (
                            <div
                                style={{
                                    padding: '16px 14px',
                                    fontSize: 12,
                                    color: 'var(--text-dim)',
                                }}
                            >
                                No task notifications yet.
                            </div>
                        ) : (
                            notifications.map((n) => (
                                <div
                                    key={n.id}
                                    style={{
                                        padding: '10px 14px',
                                        fontSize: 12,
                                        borderBottom: '1px solid var(--border-subtle)',
                                        background: n.read ? 'transparent' : 'rgba(0, 255, 150, 0.15)',
                                    }}
                                >
                                    <div style={{ fontWeight: n.read ? 400 : 600 }}>{n.message}</div>
                                    {n.createdAt && (
                                        <div
                                            style={{
                                                marginTop: 4,
                                                fontSize: 11,
                                                color: 'var(--text-dim)',
                                            }}
                                        >
                                            {new Date(n.createdAt).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

export default TaskNotificationBell

