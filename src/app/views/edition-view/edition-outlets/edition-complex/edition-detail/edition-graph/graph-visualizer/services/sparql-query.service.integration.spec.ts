import { TestBed } from '@angular/core/testing';

import { beforeEach, describe, expect, it } from 'vitest';

import { expectToBe, getItemAt } from '@testing/expect-helper';
import { RDFSTORE_INTEGRATION_TIMEOUT_MS } from '@testing/rdfstore-helper';

import { GraphList } from '@awg-views/edition-view/models/graph.model';

import { DEFAULT_PREFIXES } from '../utils/prefix.utils';
import { SparqlQueryService } from './sparql-query.service';

import graphDataOp25 from 'assets/data/edition/series/1/section/5/op25/graph.json';

/**
 * Constants: turtle, queryList.
 *
 * They keep the triples and the queries of the op. 25 graph data.
 */
const { triples: turtle, queryList } = getItemAt((graphDataOp25 as GraphList).graph, 0).rdfData;

describe(
    'SparqlQueryService (integration with rdfstore and the op. 25 graph data) (DONE)',
    { timeout: RDFSTORE_INTEGRATION_TIMEOUT_MS },
    () => {
        let service: SparqlQueryService;

        beforeEach(() => {
            TestBed.configureTestingModule({});
            service = TestBed.inject(SparqlQueryService);
        });

        describe('#parseTurtle()', () => {
            it('... should parse the turtle data with its prefixes', async () => {
                const { quadCount, prefixes } = await service.parseTurtle(turtle);

                expect(quadCount).toBeGreaterThan(0);
                expectToBe(prefixes['awg'], DEFAULT_PREFIXES['awg']);
            });
        });

        describe('#run()', () => {
            // One test per query: each run loads the graph data into a new store
            describe('... should return a result of the type of the query for', () => {
                it.each(queryList)('... $queryType: $queryLabel', async ({ queryString, queryType }) => {
                    const { result } = await service.run(queryString, turtle);

                    expectToBe(result.kind, queryType);
                    if (result.kind === 'construct') {
                        expect(result.quads.length).toBeGreaterThan(0);
                    } else if (result.kind === 'select') {
                        expect(result.bindings.length).toBeGreaterThan(0);
                    }
                });
            });

            it('... should run a query without prefix declarations', async () => {
                const query = 'CONSTRUCT WHERE { ?s rdf:type ?o }';

                const run = await service.run(query, turtle);

                expect(run.query).toMatch(/^PREFIX rdf: <http:\/\/www\.w3\.org\/1999\/02\/22-rdf-syntax-ns#>\n/);
                expectToBe(run.result.kind, 'construct');
                expect(run.result.kind === 'construct' && run.result.quads.length).toBeGreaterThan(0);
            });

            it('... should measure the duration of the run', async () => {
                const firstQuery = getItemAt(queryList, 0);

                const run = await service.run(firstQuery.queryString, turtle);

                expect(run.durationMs).toBeGreaterThan(0);
            });
        });
    }
);
