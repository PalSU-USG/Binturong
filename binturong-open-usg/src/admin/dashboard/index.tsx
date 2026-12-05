import React from 'react'
import Link from 'next/link'
import type { AdminViewServerProps } from 'payload'
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  FilePlus2,
  FileText,
  HelpCircle,
  Megaphone,
  Menu,
  Settings,
  UserCheck,
  UserPlus,
} from 'lucide-react'

import { hasRole } from '@/access/roles'
import { adminCopy } from '@/admin/copy'
import {
  loadDashboardStats,
  loadDrafts,
  loadRecentChanges,
  loadSetupStatus,
  type DashboardResult,
  type DraftItem,
  type RecentItem,
} from './queries'
import './index.scss'

type Permission = boolean | { permission?: boolean } | undefined
const allowed = (value: Permission) =>
  value === true || (typeof value === 'object' && value.permission === true)

const when = (value: string) =>
  new Date(value).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })

function DraftsCard({
  heading,
  id,
  result,
  empty,
  linkLabel,
}: {
  heading: string
  id: string
  result: DashboardResult<DraftItem>
  empty: string
  linkLabel: string
}) {
  return (
    <section aria-labelledby={id} className="admin-home__card" id={`${id}-section`}>
      <div className="admin-home__card-header">
        <h2 id={id}>{heading}</h2>
      </div>
      {!result.ok ? (
        <p role="alert" className="admin-home__error">
          {result.error}
        </p>
      ) : result.items.length === 0 ? (
        <p className="admin-home__empty">
          <Clock size={16} aria-hidden="true" />
          <span>{empty}</span>
        </p>
      ) : (
        <div className="admin-home__table-wrap">
          <table className="admin-home__table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Type</th>
                <th scope="col">Saved</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item) => (
                <tr key={item.href}>
                  <td className="admin-home__cell-title">{item.title || 'Untitled'}</td>
                  <td>{item.type}</td>
                  <td className="admin-home__cell-muted">{when(item.updatedAt)}</td>
                  <td className="admin-home__cell-action">
                    <a className="admin-home__btn" href={item.href}>
                      {linkLabel}
                      <span className="visually-hidden">: {item.title || 'Untitled'}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function RecentCard({ result }: { result: DashboardResult<RecentItem> }) {
  return (
    <section aria-labelledby="recent" className="admin-home__card" id="recent-section">
      <div className="admin-home__card-header">
        <h2 id="recent">{adminCopy.recentTitle}</h2>
      </div>
      {!result.ok ? (
        <p role="alert" className="admin-home__error">
          {result.error}
        </p>
      ) : result.items.length === 0 ? (
        <p className="admin-home__empty">{adminCopy.recentEmpty}</p>
      ) : (
        <ul className="admin-home__recent-list">
          {result.items.map((item) => (
            <li key={item.href}>
              <a className="admin-home__recent-link" href={item.href}>
                {item.title || 'Untitled'}
              </a>
              <span className="admin-home__recent-meta">
                {item.type} · {item.action} {when(item.at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function AdminHome({ initPageResult }: AdminViewServerProps) {
  const { req, permissions } = initPageResult
  const role = req.user?.role
  const canPublish = hasRole(role, 'publisher')
  const isAdmin = hasRole(role, 'admin')
  const can = (slug: string) =>
    allowed((permissions?.collections?.[slug] as { create?: Permission } | undefined)?.create)
  const canEditMenu = allowed(
    (permissions?.globals?.header as { update?: Permission } | undefined)?.update,
  )

  const [mine, waiting, recent, setup, stats] = await Promise.all([
    loadDrafts(req, { mine: true }),
    canPublish ? loadDrafts(req, { oldestFirst: true }) : Promise.resolve(null),
    loadRecentChanges(req),
    loadSetupStatus(req),
    loadDashboardStats(req),
  ])

  const showSetup =
    setup.ok && (!setup.status.hasOrganizations || !setup.status.hasAcademicYears)
  const setupDoneCount = setup.ok
    ? Number(setup.status.hasOrganizations) + Number(setup.status.hasAcademicYears)
    : 0

  return (
    <div className="admin-home">
      <header className="admin-home__top">
        <div className="admin-home__heading">
          <h1 className="admin-home__title">Dashboard</h1>
          <p className="admin-home__intro">
            PalSU USG Portal · Signed in as{' '}
            <span className="admin-home__role-pill">
              {role === 'super_admin'
                ? 'Super-admin'
                : role
                  ? role.charAt(0).toUpperCase() + role.slice(1)
                  : 'Staff'}
            </span>
          </p>
        </div>
        <div className="admin-home__top-actions">
          {can('posts') && (
            <Link className="admin-home__secondary-btn" href="/admin/collections/posts/create">
              <Megaphone size={16} aria-hidden="true" />
              <span>{adminCopy.taskPost}</span>
            </Link>
          )}
          {can('issuances') && (
            <Link className="admin-home__primary-btn" href="/admin/collections/issuances">
              <FilePlus2 size={17} aria-hidden="true" />
              <span>{adminCopy.taskIssuance}</span>
            </Link>
          )}
        </div>
      </header>

      <section aria-label="Portal overview" className="admin-home__stats">
        {!stats.ok ? (
          <p role="alert" className="admin-home__error">
            {stats.error}
          </p>
        ) : (
          <>
            <Link className="admin-home__stat" href="/admin/collections/issuances">
              <span className="admin-home__stat-head">
                <span className="admin-home__stat-label">Published issuances</span>
                <FileText size={16} className="admin-home__stat-icon" aria-hidden="true" />
              </span>
              <strong className="admin-home__stat-value">{stats.stats.publishedIssuances}</strong>
            </Link>
            <Link className="admin-home__stat" href="/admin/collections/reports">
              <span className="admin-home__stat-head">
                <span className="admin-home__stat-label">Published reports</span>
                <BarChart3 size={16} className="admin-home__stat-icon" aria-hidden="true" />
              </span>
              <strong className="admin-home__stat-value">{stats.stats.publishedReports}</strong>
            </Link>
            <Link className="admin-home__stat" href="/admin/collections/posts">
              <span className="admin-home__stat-head">
                <span className="admin-home__stat-label">Published notices</span>
                <Megaphone size={16} className="admin-home__stat-icon" aria-hidden="true" />
              </span>
              <strong className="admin-home__stat-value">{stats.stats.publishedPosts}</strong>
            </Link>
            {canPublish ? (
              <a
                className={`admin-home__stat admin-home__stat--pending${
                  stats.stats.pendingDrafts > 0 ? ' admin-home__stat--active-warn' : ''
                }`}
                href="#waiting-section"
              >
                <span className="admin-home__stat-head">
                  <span className="admin-home__stat-label">Pending review</span>
                  <Clock size={16} className="admin-home__stat-icon" aria-hidden="true" />
                </span>
                <strong className="admin-home__stat-value">{stats.stats.pendingDrafts}</strong>
              </a>
            ) : (
              <a
                className={`admin-home__stat admin-home__stat--pending${
                  stats.stats.myDrafts > 0 ? ' admin-home__stat--active-warn' : ''
                }`}
                href="#your-drafts-section"
              >
                <span className="admin-home__stat-head">
                  <span className="admin-home__stat-label">Your drafts</span>
                  <Clock size={16} className="admin-home__stat-icon" aria-hidden="true" />
                </span>
                <strong className="admin-home__stat-value">{stats.stats.myDrafts}</strong>
              </a>
            )}
            {isAdmin && stats.stats.pendingAccessRequests !== null && (
              <Link
                className={`admin-home__stat${
                  stats.stats.pendingAccessRequests > 0 ? ' admin-home__stat--active-warn' : ''
                }`}
                href="/admin/site-management"
              >
                <span className="admin-home__stat-head">
                  <span className="admin-home__stat-label">Access requests</span>
                  <UserCheck size={16} className="admin-home__stat-icon" aria-hidden="true" />
                </span>
                <strong className="admin-home__stat-value">
                  {stats.stats.pendingAccessRequests}
                </strong>
              </Link>
            )}
          </>
        )}
      </section>

      <div className="admin-home__grid">
        <div className="admin-home__col">
          <section aria-labelledby="start-heading" className="admin-home__card">
            <div className="admin-home__card-header">
              <h2 id="start-heading">{adminCopy.homeTitle}</h2>
            </div>
            <div className="admin-home__task-list">
              {can('posts') && (
                <Link className="admin-home__task-row" href="/admin/collections/posts/create">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <Megaphone size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">{adminCopy.taskPost}</strong>
                    <span className="admin-home__task-help">{adminCopy.taskPostHelp}</span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              {can('reports') && (
                <Link className="admin-home__task-row" href="/admin/collections/reports/create">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <BarChart3 size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">{adminCopy.taskReport}</strong>
                    <span className="admin-home__task-help">{adminCopy.taskReportHelp}</span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              {can('people') && (
                <Link className="admin-home__task-row" href="/admin/collections/people/create">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <UserPlus size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">{adminCopy.taskPerson}</strong>
                    <span className="admin-home__task-help">{adminCopy.taskPersonHelp}</span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              {can('offices') && (
                <Link className="admin-home__task-row" href="/admin/collections/offices/create">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <Building2 size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">{adminCopy.taskOffice}</strong>
                    <span className="admin-home__task-help">Organizational chart entry.</span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              {canEditMenu && (
                <Link className="admin-home__task-row" href="/admin/globals/header">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <Menu size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">{adminCopy.taskMenu}</strong>
                    <span className="admin-home__task-help">{adminCopy.taskMenuHelp}</span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              {isAdmin && (
                <Link className="admin-home__task-row" href="/admin/site-management">
                  <span className="admin-home__task-icon" aria-hidden="true">
                    <Settings size={17} />
                  </span>
                  <span className="admin-home__task-body">
                    <strong className="admin-home__task-label">Site management</strong>
                    <span className="admin-home__task-help">
                      Staff accounts, access requests, and tools.
                    </span>
                  </span>
                  <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
                </Link>
              )}
              <Link className="admin-home__task-row" href="/admin/how-to">
                <span className="admin-home__task-icon" aria-hidden="true">
                  <HelpCircle size={17} />
                </span>
                <span className="admin-home__task-body">
                  <strong className="admin-home__task-label">{adminCopy.taskHowTo}</strong>
                  <span className="admin-home__task-help">{adminCopy.taskHowToHelp}</span>
                </span>
                <ChevronRight size={15} className="admin-home__task-arrow" aria-hidden="true" />
              </Link>
            </div>
          </section>

          <DraftsCard
            heading={adminCopy.yourDrafts}
            id="your-drafts"
            result={mine}
            empty={adminCopy.yourDraftsEmpty}
            linkLabel={adminCopy.continue}
          />
        </div>

        <div className="admin-home__col">
          {showSetup && (
            <section
              aria-labelledby="setup-heading"
              className="admin-home__card admin-home__card--accent"
            >
              <div className="admin-home__card-header">
                <h2 id="setup-heading">{adminCopy.setupTitle}</h2>
                <span className="admin-home__badge">{setupDoneCount} of 2</span>
              </div>
              <ul className="admin-home__checklist">
                <li>
                  {setup.status.hasOrganizations ? (
                    <>
                      <CheckCircle2
                        size={18}
                        className="admin-home__check-done"
                        aria-hidden="true"
                      />
                      <span className="admin-home__check-text admin-home__check-text--done">
                        <span className="visually-hidden">Done: </span>
                        {adminCopy.setupOrg}
                      </span>
                    </>
                  ) : (
                    <>
                      <Circle size={18} className="admin-home__check-todo" aria-hidden="true" />
                      <span className="admin-home__check-text">{adminCopy.setupOrg}</span>
                      {can('organizations') && (
                        <Link
                          className="admin-home__strong-btn"
                          href="/admin/collections/organizations/create"
                        >
                          {adminCopy.setupAdd}
                        </Link>
                      )}
                    </>
                  )}
                </li>
                <li>
                  {setup.status.hasAcademicYears ? (
                    <>
                      <CheckCircle2
                        size={18}
                        className="admin-home__check-done"
                        aria-hidden="true"
                      />
                      <span className="admin-home__check-text admin-home__check-text--done">
                        <span className="visually-hidden">Done: </span>
                        {adminCopy.setupYear}
                      </span>
                    </>
                  ) : (
                    <>
                      <Circle size={18} className="admin-home__check-todo" aria-hidden="true" />
                      <span className="admin-home__check-text">{adminCopy.setupYear}</span>
                      {can('academic-years') && (
                        <Link
                          className="admin-home__strong-btn"
                          href="/admin/collections/academic-years/create"
                        >
                          {adminCopy.setupAdd}
                        </Link>
                      )}
                    </>
                  )}
                </li>
              </ul>
            </section>
          )}

          {waiting && (
            <DraftsCard
              heading={adminCopy.waitingTitle}
              id="waiting"
              result={waiting}
              empty={adminCopy.waitingEmpty}
              linkLabel={adminCopy.openAndReview}
            />
          )}

          <RecentCard result={recent} />
        </div>
      </div>
    </div>
  )
}
