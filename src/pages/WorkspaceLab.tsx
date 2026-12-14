import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { DetectionLabPage } from './DetectionLabPage'

export default function WorkspaceLab() {
  const { user } = useAuth()
  if (!user) return null
  const id = user.id
  async function load() {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('user_id', id)
      .order('event_time', { ascending: false })
      .limit(500)
    if (error) throw error
    return data ?? []
  }
  return <DetectionLabPage account={{ id, load }} />
}
