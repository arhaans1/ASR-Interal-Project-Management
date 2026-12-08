// A project is run by one operator, or by two working on it together.
// operator_id is the main one; second_operator_id is optional.

export const operatorIdsOf = (client: { operator_id?: string | null; second_operator_id?: string | null }): string[] =>
    [client.operator_id, client.second_operator_id].filter((id, i, all): id is string => Boolean(id) && all.indexOf(id) === i);

// "Arhaan", "Arhaan & Niladri"
export const joinNames = (names: string[]): string => names.join(' & ');
