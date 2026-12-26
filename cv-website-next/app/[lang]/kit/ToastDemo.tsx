'use client'

import ThreadLink from '@/components/ui/ThreadLink'
import { useToast } from '@/components/ui/Toast'

export default function ToastDemo({ label, message }: { label: string; message: string }) {
  const toast = useToast()
  return <ThreadLink onClick={() => toast(message)}>{label}</ThreadLink>
}
