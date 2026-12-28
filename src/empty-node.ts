// SPDX-License-Identifier: Apache-2.0

import { Fragment, isValidElement } from 'react'
import type { ReactNode } from 'react'

/**
 * Tells whether a node is one React draws nothing for, looking inside the lists and the fragments it holds.
 * @param node - The node.
 * @returns Whether it holds no element, no text and no promise of either.
 */
export function isEmptyNode(node: ReactNode): boolean {
	if (Array.isArray(node)) {
		return node.every((child: ReactNode) => isEmptyNode(child))
	}
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return node.type === Fragment && isEmptyNode(node.props.children)
	}
	return node === undefined || node === null || node === '' || typeof node === 'boolean'
}
