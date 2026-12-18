import stageCube1 from '#lib/assets/images/sphere_1.webp';
import stageCube2 from '#lib/assets/images/sphere_2.webp';
import stageCube3 from '#lib/assets/images/sphere_3.webp';
import stageCube4 from '#lib/assets/images/sphere_4.webp';
import sparklineNrr from '#lib/assets/svg/etc/sparkline-nrr.svg';
import sparklineOnboardTime from '#lib/assets/svg/etc/sparkline-onboard-time.svg';
import sparklinePipelineVelocity from '#lib/assets/svg/etc/sparkline-pipeline-velocity.svg';
import sparklineRejectionRate from '#lib/assets/svg/etc/sparkline-rejection-rate.svg';
import dealPipelineIcon from '#lib/assets/svg/icons/light/deal-pipeline.svg';
import expansionEngineIcon from '#lib/assets/svg/icons/light/expansion-engine.svg';
import handoffGateIcon from '#lib/assets/svg/icons/light/handoff-gate.svg';

export const navLinks = [
	{ label: 'Alur Handoff', href: '#handoff' },
	{ label: 'Domain', href: '#domain' },
	{ label: 'Portal', href: '#visibilitas' },
	{ label: 'Untuk Tim', href: '#sektor' }
] as const;

export const handoffStages = [
	{
		image: stageCube1,
		badge: '01 · TRIGGER',
		badgeClass: 'border-brand-teal/40 bg-brand-teal/15 text-brand-teal',
		title: 'Closed-Won Terkunci',
		description: 'Nilai & syarat deal terkunci otomatis.',
		footer: 'SLA Clock Arm'
	},
	{
		image: stageCube2,
		badge: '02 · INPUT',
		badgeClass: 'border-brand-cyan/40 bg-brand-cyan/15 text-brand-cyan',
		title: 'Handoff Brief Sales',
		description: 'Sales wajib lengkapi dokumen serah terima.',
		footer: 'Required Fields'
	},
	{
		image: stageCube3,
		badge: '03 · VALIDATION',
		badgeClass: 'border-brand-blue/40 bg-brand-blue/15 text-sky-300',
		title: 'Review Account Manager',
		description: 'AM meninjau: terima atau minta klarifikasi.',
		footer: 'Approve / Clarify'
	},
	{
		image: stageCube4,
		badge: '04 · AUTOMATION',
		badgeClass: 'border-brand-indigo/40 bg-brand-indigo/20 text-violet-300',
		title: 'Akun Aktif & SLA Otomatis',
		description: 'Tugas onboarding & SLA langsung berjalan.',
		footer: 'Client Portal Live'
	}
] as const;

export const portalTasks = [
	{ label: 'Upload Logo & Brand Guide', status: 'Selesai', tone: 'done' },
	{ label: 'Akses Akun Iklan', status: 'Berjalan', tone: 'progress' },
	{ label: 'Persetujuan Tahap 3/5', status: 'Menunggu', tone: 'pending' }
] as const;

export const executiveKpis = [
	{
		value: '4.2 Hari',
		label: 'Avg. Time-to-Onboard',
		delta: '-1.8 Hari',
		deltaClass: 'bg-brand-teal/15 text-brand-teal',
		sparkline: sparklineOnboardTime
	},
	{
		value: '3.1%',
		label: 'Handoff Rejection Rate',
		delta: '-0.5%',
		deltaClass: 'bg-rose-500/15 text-rose-300',
		sparkline: sparklineRejectionRate
	},
	{
		value: '+38%',
		label: 'Pipeline Velocity',
		delta: '+12% MoM',
		deltaClass: 'bg-brand-cyan/15 text-brand-cyan',
		sparkline: sparklinePipelineVelocity
	},
	{
		value: '118%',
		label: 'Net Revenue Retention',
		delta: null,
		deltaClass: '',
		sparkline: sparklineNrr
	}
] as const;

export const sectors = [
	{
		title: 'Agensi Pemasaran & Kreatif',
		description: 'Handoff cepat dari sales ke tim kreatif tanpa kehilangan brief klien.',
		tags: ['Magic Link Portal', 'SLA Review', 'Aset Terpusat'],
		icon: dealPipelineIcon,
		bannerClass: 'bg-linear-to-r from-[#00c49f] to-[#00a2c7]',
		foldColor: '#067d68',
		slashColor: '#00a2c7'
	},
	{
		title: 'Startup B2B SaaS (HRIS & ERP)',
		description: 'Transisi Closed-Won ke tim implementasi dengan pantauan retensi otomatis.',
		tags: ['Time-to-Value', 'Health Score', 'Ekspansi H-60'],
		icon: expansionEngineIcon,
		bannerClass: 'bg-linear-to-r from-[#00b4db] to-[#1e5ef3]',
		foldColor: '#0b6f94',
		slashColor: '#1e5ef3'
	},
	{
		title: 'Software House & Konsultan',
		description: 'Pemetaan pemangku kepentingan & kickoff proyek yang terstandarisasi.',
		tags: ['Milestone', 'Stakeholder Map', 'Approval'],
		icon: handoffGateIcon,
		bannerClass: 'bg-linear-to-r from-[#1e56ff] to-[#6c28fe]',
		foldColor: '#163ab8',
		slashColor: '#6c28fe'
	}
] as const;

export const footerColumns = [
	{
		heading: 'Produk',
		links: [
			{ label: 'Masalah', href: '#masalah' },
			{ label: 'Alur Handoff', href: '#handoff' },
			{ label: 'Empat Domain', href: '#domain' },
			{ label: 'Client Portal', href: '#visibilitas' }
		]
	},
	{
		heading: 'Solusi',
		links: [
			{ label: 'Agensi Kreatif', href: '#sektor' },
			{ label: 'Startup B2B SaaS', href: '#sektor' },
			{ label: 'Software House', href: '#sektor' }
		]
	},
	{
		heading: 'Navigasi',
		links: [
			{ label: 'Beranda', href: '#top' },
			{ label: 'Dashboard KPI', href: '#visibilitas' },
			{ label: 'Coba Demo', href: '#cta' }
		]
	}
] as const;
