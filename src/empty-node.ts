// SPDX-License-Identifier: Apache-2.0

import { Fragment, isValidElement } from 'react'
import type { ReactNode } from 'react'

/**
 * Tells whether a node is one React draws nothing for, looking inside the lists and the fragments it holds.
 * @param node - The node.
 * @returns Whether it holds no element, no text, and no promise or iterator of either.
 */
export function isEmptyNode(node: ReactNode): boolean {
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return node.type === Fragment && isEmptyNode(node.props.children)
	}
	if (typeof node === 'object' && node !== null && Symbol.iterator in node) {
		const iterator: unknown = node[Symbol.iterator]()
		return iterator !== node && [...node].every(isEmptyNode)
	}
	return node === undefined || node === null || node === '' || typeof node === 'boolean'
}
