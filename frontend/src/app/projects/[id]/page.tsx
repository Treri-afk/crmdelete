'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { ProjectDetail, Task, TaskStatus, TaskPriority, Client, Deal, ProjectStatus, ProjectPriority } from '@/lib/types'
import { projectPriorityMeta, projectStatusMeta, taskPriorityMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Modal from '@/components/ui/Modal'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'

function daysUntil(deadline: string) {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000)
}

const emptyTaskForm = {
  title: '', description: '',
  priority: 'MEDIUM' as TaskPriority,
  dueDate: '', clientId: '', dealId: '',
}

const COLUMNS: { status: TaskStatus; label: string; accent: string; bg: string }[] = [
  { status: 'TODO',        label: 'À faire',  accent: 'text-muted',   bg: 'border-white/5' },
  { status: 'IN_PROGRESS', label: 'En cours', accent: 'text-primary', bg: 'border-primary/20' },
  { status: 'DONE',        label: 'Terminé',  accent: 'text-success', bg: 'border-success/20' },
]

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router  = useRouter()

  const [project, setProject]   = useState<ProjectDetail | null>(null)
  const [clients, setClients]   = useState<Client[]>([])
  const [deals, setDeals]       = useState<Deal[]>([])
  const [taskOpen, setTaskOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [taskForm, setTaskForm] = useState(emptyTaskForm)
  const [taskLoading, setTaskLoading] = useState(false)
  const [editProjectOpen, setEditProjectOpen] = useState(false)
  const [projectForm, setProjectForm] = useState({ title: '', description: '', status: 'ACTIVE' as ProjectStatus, priority: 'MEDIUM' as ProjectPriority, deadline: '', clientId: '' })
  const [projectLoading, setProjectLoading] = useState(false)

  const load = () => apiFetch<ProjectDetail>(`/api/projects/${id}`).then(setProject)

  useEffect(() => {
    load()
    apiFetch<Client[]>('/api/clients').then(setClients)
    apiFetch<Deal[]>('/api/deals').then(setDeals)
  }, [id])

  useEffect(() => {
    if (project) {
      setProjectForm({
        title:       project.title,
        description: project.description ?? '',
        status:      project.status,
        priority:    project.priority,
        deadline:    project.deadline ? project.deadline.slice(0, 10) : '',
        clientId:    project.clientId ?? '',
      })
    }
  }, [project])

  const openCreateTask = () => { setEditTask(null); setTaskForm(emptyTaskForm); setTaskOpen(true) }
  const openEditTask   = (t: Task) => {
    setEditTask(t)
    setTaskForm({
      title:       t.title,
      description: t.description ?? '',
      priority:    t.priority,
      dueDate:     t.dueDate ? t.dueDate.slice(0, 10) : '',
      clientId:    t.clientId ?? '',
      dealId:      t.dealId ?? '',
    })
    setTaskOpen(true)
  }

  const submitTask = async () => {
    setTaskLoading(true)
    const payload: any = {
      title:       taskForm.title,
      description: taskForm.description || null,
      priority:    taskForm.priority,
      dueDate:     taskForm.dueDate ? new Date(taskForm.dueDate).toISOString() : null,
      clientId:    taskForm.clientId || null,
      dealId:      taskForm.dealId || null,
      projectId:   id,
    }
    try {
      if (editTask) await apiFetch(`/api/tasks/${editTask.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      else await apiFetch('/api/tasks', { method: 'POST', body: JSON.stringify(payload) })
      setTaskOpen(false); load()
    } finally { setTaskLoading(false) }
  }

  const deleteTask = async (taskId: string) => {
    if (!confirm('Supprimer cette tâche ?')) return
    await apiFetch(`/api/tasks/${taskId}`, { method: 'DELETE' }); load()
  }

  const setTaskStatus = async (t: Task, status: TaskStatus) => {
    await apiFetch(`/api/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); load()
  }

  const submitProject = async () => {
    setProjectLoading(true)
    const payload: any = {
      title:       projectForm.title,
      description: projectForm.description || null,
      status:      projectForm.status,
      priority:    projectForm.priority,
      deadline:    projectForm.deadline ? new Date(projectForm.deadline).toISOString() : null,
      clientId:    projectForm.clientId || null,
    }
    try {
      await apiFetch(`/api/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
      setEditProjectOpen(false); load()
    } finally { setProjectLoading(false) }
  }

  const deleteProject = async () => {
    if (!confirm('Supprimer ce projet ? Les tâches liées ne seront pas supprimées.')) return
    await apiFetch(`/api/projects/${id}`, { method: 'DELETE' })
    router.push('/projects')
  }

  if (!project) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const tasks      = project.tasks
  const total      = tasks.length
  const doneCount  = tasks.filter(t => t.status === 'DONE').length
  const pct        = total === 0 ? 0 : Math.round((doneCount / total) * 100)
  const remaining  = total - doneCount
  const pMeta      = projectPriorityMeta[project.priority]
  const sMeta      = projectStatusMeta[project.status]

  const todayStr   = new Date().toISOString().slice(0, 10)
  const overdueCount = tasks.filter(t => t.status !== 'DONE' && t.dueDate && t.dueDate.slice(0, 10) < todayStr).length

  let deadlineInfo: { text: string; cls: string } | null = null
  if (project.deadline) {
    const days = daysUntil(project.deadline)
    if (days < 0)   deadlineInfo = { text: `${Math.abs(days)}j de retard`, cls: 'text-danger' }
    else if (days === 0) deadlineInfo = { text: "Deadline aujourd'hui !", cls: 'text-danger font-bold' }
    else if (days <= 3)  deadlineInfo = { text: `J-${days} — deadline très proche 🔥`, cls: 'text-danger font-semibold' }
    else if (days <= 7)  deadlineInfo = { text: `J-${days} avant deadline`, cls: 'text-amber-400' }
    else deadlineInfo = { text: `Deadline : ${fmt.date(project.deadline)}`, cls: 'text-muted' }
  }

  const clientOptions = [{ value: '', label: 'Aucun client' }, ...clients.map(c => ({ value: c.id, label: c.name }))]
  const dealOptions   = [{ value: '', label: 'Aucun deal' }, ...deals.map(d => ({ value: d.id, label: d.title }))]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Link href="/projects" className="text-xs text-muted hover:text-primary transition-colors">← Projets</Link>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-[#E5E7EB]">{project.title}</h1>
            <Badge variant={pMeta.badge}>{pMeta.label}</Badge>
            <Badge variant={sMeta.badge}>{sMeta.label}</Badge>
          </div>
          {project.description && <p className="text-sm text-muted mt-1">{project.description}</p>}
          {deadlineInfo && <p className={`text-sm mt-1 ${deadlineInfo.cls}`}>{deadlineInfo.text}</p>}
          {project.client && (
            <Link href={`/crm/${project.clientId}`} className="text-xs text-muted hover:text-primary transition-colors mt-1 inline-block">
              {project.client.company ?? project.client.name}
            </Link>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => setEditProjectOpen(true)}>Modifier</Button>
          <Button onClick={openCreateTask} size="sm">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            Ajouter une tâche
          </Button>
        </div>
      </div>

      {/* Progress bar + stats */}
      <Card>
        <div className="flex items-center gap-6">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted">Avancement global</span>
              <span className="text-sm font-semibold text-[#E5E7EB] tabular-nums">{pct}%</span>
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-success' : 'bg-primary'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            {[
              { label: 'Total',     value: total,      cls: 'text-[#E5E7EB]' },
              { label: 'Restantes', value: remaining,  cls: remaining > 0 ? 'text-primary' : 'text-muted' },
              { label: 'Terminées', value: doneCount,  cls: 'text-success' },
              ...(overdueCount > 0 ? [{ label: 'En retard', value: overdueCount, cls: 'text-danger' }] : []),
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className={`text-xl font-bold tabular-nums ${s.cls}`}>{s.value}</p>
                <p className="text-[10px] text-muted mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Columns */}
      <div className="grid grid-cols-3 gap-4">
        {COLUMNS.map(col => {
          const colTasks = tasks.filter(t => t.status === col.status)
          return (
            <div key={col.status}>
              <div className="flex items-center gap-2 mb-3 px-1">
                <span className={`text-xs font-semibold uppercase tracking-widest ${col.accent}`}>{col.label}</span>
                <span className="text-xs text-muted">{colTasks.length}</span>
              </div>
              <div className={`rounded-xl border ${col.bg} min-h-32 p-2 space-y-2`}>
                {colTasks.length === 0 && (
                  <p className="text-xs text-muted text-center py-6">Aucune tâche</p>
                )}
                {colTasks.map(t => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    onEdit={openEditTask}
                    onDelete={deleteTask}
                    onStatusChange={setTaskStatus}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Task modal */}
      <Modal open={taskOpen} onClose={() => setTaskOpen(false)} title={editTask ? 'Modifier la tâche' : 'Nouvelle tâche'} size="sm">
        <div className="space-y-4">
          <Input label="Titre *" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} placeholder="Maquette homepage..." />
          <Input label="Description" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} placeholder="Détails..." />
          <Select label="Priorité" value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
            options={[{ value: 'LOW', label: 'Basse' }, { value: 'MEDIUM', label: 'Moyenne' }, { value: 'HIGH', label: 'Haute' }, { value: 'URGENT', label: 'Urgente' }]} />
          <Input label="Date d'échéance" type="date" value={taskForm.dueDate} onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setTaskOpen(false)}>Annuler</Button>
            <Button className="flex-1" loading={taskLoading} onClick={submitTask} disabled={!taskForm.title.trim()}>
              {editTask ? 'Enregistrer' : 'Créer'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit project modal */}
      <Modal open={editProjectOpen} onClose={() => setEditProjectOpen(false)} title="Modifier le projet" size="sm">
        <div className="space-y-4">
          <Input label="Titre *" value={projectForm.title} onChange={e => setProjectForm(f => ({ ...f, title: e.target.value }))} />
          <Input label="Description" value={projectForm.description} onChange={e => setProjectForm(f => ({ ...f, description: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Statut" value={projectForm.status} onChange={e => setProjectForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
              options={[{ value: 'ACTIVE', label: 'Actif' }, { value: 'COMPLETED', label: 'Terminé' }, { value: 'ARCHIVED', label: 'Archivé' }]} />
            <Select label="Priorité" value={projectForm.priority} onChange={e => setProjectForm(f => ({ ...f, priority: e.target.value as ProjectPriority }))}
              options={[{ value: 'LOW', label: 'Basse' }, { value: 'MEDIUM', label: 'Moyenne' }, { value: 'HIGH', label: 'Haute' }, { value: 'URGENT', label: 'Urgente' }]} />
          </div>
          <Input label="Deadline" type="date" value={projectForm.deadline} onChange={e => setProjectForm(f => ({ ...f, deadline: e.target.value }))} />
          <Select label="Client lié" value={projectForm.clientId} onChange={e => setProjectForm(f => ({ ...f, clientId: e.target.value }))} options={clientOptions} />
          <div className="flex gap-2 pt-2">
            <Button variant="danger" size="sm" onClick={deleteProject}>Supprimer</Button>
            <div className="flex-1" />
            <Button variant="secondary" onClick={() => setEditProjectOpen(false)}>Annuler</Button>
            <Button loading={projectLoading} onClick={submitProject} disabled={!projectForm.title.trim()}>Enregistrer</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function TaskCard({ task: t, onEdit, onDelete, onStatusChange }: {
  task: Task
  onEdit: (t: Task) => void
  onDelete: (id: string) => void
  onStatusChange: (t: Task, s: TaskStatus) => void
}) {
  const pMeta    = taskPriorityMeta[t.priority]
  const todayStr = new Date().toISOString().slice(0, 10)
  const isOverdue = t.status !== 'DONE' && t.dueDate && t.dueDate.slice(0, 10) < todayStr
  const isDone   = t.status === 'DONE'

  const NEXT: Record<TaskStatus, TaskStatus> = { TODO: 'IN_PROGRESS', IN_PROGRESS: 'DONE', DONE: 'TODO' }

  return (
    <div className={`group rounded-lg border border-white/5 bg-surface p-3 transition-all hover:border-white/10 ${isDone ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-2">
        {/* Status toggle */}
        <button
          onClick={() => onStatusChange(t, NEXT[t.status])}
          className={`mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${isDone ? 'border-success bg-success/20' : 'border-white/30 hover:border-white/60'}`}
        >
          {isDone && <svg className="w-2.5 h-2.5 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
        </button>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-medium text-[#E5E7EB] leading-snug ${isDone ? 'line-through' : ''}`}>{t.title}</p>
          {t.description && <p className="text-[10px] text-muted mt-0.5 truncate">{t.description}</p>}
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <Badge variant={pMeta.badge} className="text-[10px] px-1.5 py-0">{pMeta.label}</Badge>
            {t.dueDate && (
              <span className={`text-[10px] ${isOverdue ? 'text-danger font-semibold' : 'text-muted'}`}>
                {isOverdue ? '⚠ ' : ''}{fmt.dateShort(t.dueDate)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={() => onEdit(t)} className="text-muted hover:text-[#E5E7EB] transition-colors">
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button onClick={() => onDelete(t.id)} className="text-muted hover:text-danger transition-colors">
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6M9 6V4h6v2"/></svg>
          </button>
        </div>
      </div>
    </div>
  )
}
