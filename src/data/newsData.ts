export interface NewsItem {
    key: string;
    date: string;
    image: string;
}

export const newsItems: NewsItem[] = [
    {
        key: 'item1',
        date: '25 Nov 2019',
        image: '/news/basic_1502_pl-5845.jpg',
    },
    {
        key: 'item2',
        date: '13 Nov 2019',
        image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item3',
        date: '04 Nov 2018',
        image: 'https://images.unsplash.com/photo-1563884394073-441616c68a41?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item4',
        date: '16 Nov 2019',
        image: '/images/news/basic_1459_pl-9839.jpg',
    },
    {
        key: 'item5',
        date: '2019',
        image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item6',
        date: '2018',
        image: 'https://images.unsplash.com/photo-1666214280557-f1b50201579f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item7',
        date: '04 Oct 2018',
        image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item8',
        date: '24 May 2018',
        image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item9',
        date: '26 Apr 2018',
        image: 'https://images.unsplash.com/photo-1559839734-2b71f1536783?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item10',
        date: '21 Mar 2018',
        image: 'https://images.unsplash.com/photo-1559839734-2b71f1536783?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item11',
        date: '16 Mar 2018',
        image: 'https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item12',
        date: '07 Mar 2018',
        image: 'https://images.unsplash.com/photo-1576091160550-217358c7db11?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item13',
        date: '11 Oct 2017',
        image: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
    {
        key: 'item14',
        date: '06 Oct 2017',
        image: 'https://images.unsplash.com/photo-1581056771107-2475963df23b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    },
];

export const sortNewsByDate = (items: NewsItem[]): NewsItem[] => {
    return [...items].sort((a, b) => {
        const dateA = new Date(a.date.length === 4 ? `01 Jan ${a.date}` : a.date).getTime();
        const dateB = new Date(b.date.length === 4 ? `01 Jan ${b.date}` : b.date).getTime();
        return dateB - dateA;
    });
};
