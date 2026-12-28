import stageSphere1 from '#lib/assets/images/sphere_1.webp';
import stageSphere2 from '#lib/assets/images/sphere_2.webp';
import stageSphere3 from '#lib/assets/images/sphere_3.webp';
import stageSphere4 from '#lib/assets/images/sphere_4.webp';
import dealPipelineIcon from '#lib/assets/svg/icons/light/deal-pipeline.svg';
import expansionEngineIcon from '#lib/assets/svg/icons/light/expansion-engine.svg';
import handoffGateIcon from '#lib/assets/svg/icons/light/handoff-gate.svg';

export const handoffStages = [
	{
		image: stageSphere1,
		badge: '01 · TRIGGER',
		badgeClass: 'border-brand-teal/40 bg-brand-teal/15 text-brand-teal',
		title: 'Closed-Won Terkunci',
		description: 'Nilai & syarat deal terkunci otomatis.',
		footer: 'SLA Clock Arm'
	},
	{
		image: stageSphere2,
		badge: '02 · INPUT',
		badgeClass: 'border-brand-cyan/40 bg-brand-cyan/15 text-brand-cyan',
		title: 'Handoff Brief Sales',
		description: 'Sales wajib lengkapi dokumen serah terima.',
		footer: 'Required Fields'
	},
	{
		image: stageSphere3,
		badge: '03 · VALIDATION',
		badgeClass: 'border-brand-blue/40 bg-brand-blue/15 text-sky-300',
		title: 'Review Account Manager',
		description: 'AM meninjau: terima atau minta klarifikasi.',
		footer: 'Approve / Clarify'
	},
	{
		image: stageSphere4,
		badge: '04 · AUTOMATION',
		badgeClass: 'border-brand-indigo/40 bg-brand-indigo/20 text-violet-300',
		title: 'Akun Aktif & SLA Otomatis',
		description: 'Tugas onboarding & SLA langsung berjalan.',
		footer: 'Client Portal Live'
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
			{ label: 'Client Portal', href: '#domain' }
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
			{ label: 'Gerbang Handoff', href: '#handoff' },
			{ label: 'Coba Demo', href: '#cta' }
		]
	}
] as const;
