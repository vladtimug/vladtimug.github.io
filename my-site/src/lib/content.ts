// The site index shown in the sidebar. Add each new post under its series.
export type Post = { title: string; href: string };
export type Series = { title: string; href: string; posts: Post[] };

export const series: Series[] = [
	{
		title: 'MIT 18.06: Linear algebra',
		href: '/courses/mit-1806',
		posts: [
			{
				title: 'Differences and Sums: Calculus in Disguise',
				href: '/courses/mit-1806/differences-and-sums'
			}
		]
	}
];
