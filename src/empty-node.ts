// SPDX-License-Identifier: Apache-2.0

import { Fragment, isValidElement } from 'react'
import type { ReactNode } from 'react'

/**
 * Tells whether a node is a list, a set or another iterable of nodes.
 * @param node - The node.
 * @returns Whether React reads the nodes it draws from an iterator of this one.
 */
function isIterable(node: ReactNode): node is Iterable<ReactNode> & object {
	return typeof node === 'object' && node !== null && Symbol.iterator in node
}

/**
 * Tells whether each node of an iterable is empty, without reading one that gives its nodes only once.
 * @param nodes - The iterable.
 * @returns Whether it holds only empty nodes, false for an iterator such as a generator.
 */
function holdsOnlyEmptyNodes(nodes: Iterable<ReactNode>): boolean {
	const iterator: unknown = nodes[Symbol.iterator]()
	return iterator !== nodes && [...nodes].every(isEmptyNode)
}

/**
 * Tells whether a node is one React draws nothing for, looking inside the lists and the fragments it holds.
 * @param node - The node.
 * @returns Whether it holds no element, no text, and no promise or iterator of either.
 */
export function isEmptyNode(node: ReactNode): boolean {
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return node.type === Fragment && isEmptyNode(node.props.children)
	}
	if (isIterable(node)) {
		return holdsOnlyEmptyNodes(node)
	}
	return node === undefined || node === null || node === '' || typeof node === 'boolean'
}
