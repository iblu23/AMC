export type DataItem = {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    updatedAt?: string;
};

const items: DataItem[] = [
    {
        id: 1,
        title: 'Sample Item 1',
        description: 'Description for item 1',
        createdAt: new Date().toISOString(),
    },
    {
        id: 2,
        title: 'Sample Item 2',
        description: 'Description for item 2',
        createdAt: new Date().toISOString(),
    },
];

let nextId = 3;

export function getItems(): DataItem[] {
    return items;
}

export function getItemById(id: number): DataItem | undefined {
    return items.find((item) => item.id === id);
}

export function createItem(title: string, description: string): DataItem {
    const item: DataItem = {
        id: nextId++,
        title,
        description,
        createdAt: new Date().toISOString(),
    };

    items.push(item);
    return item;
}

export function updateItem(
    id: number,
    data: { title?: string; description?: string }
): DataItem | undefined {
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return undefined;

    items[index] = {
        ...items[index],
        title: data.title ?? items[index].title,
        description: data.description !== undefined ? data.description : items[index].description,
        updatedAt: new Date().toISOString(),
    };

    return items[index];
}

export function deleteItem(id: number): DataItem | undefined {
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return undefined;

    const [removed] = items.splice(index, 1);
    return removed;
}
