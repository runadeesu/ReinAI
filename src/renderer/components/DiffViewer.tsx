import React from 'react';
import * as Diff from 'diff';
import type { DiffData } from '../types';

interface DiffViewerProps {
  data: DiffData;
}

export function DiffViewer({ data }: DiffViewerProps) {
  const changes = Diff.diffLines(data.oldCode, data.newCode);

  let oldLine = 1;
  let newLine = 1;

  return (
    <div className="diff-container">
      <div className="diff-header">
        <span className="diff-title">
          {data.filename ? `Changes: ${data.filename}` : 'Code Diff'}
        </span>
      </div>
      <div className="diff-body">
        {changes.map((change, i) => {
          const lines = change.value.split('\n').filter((l, idx, arr) =>
            idx < arr.length - 1 || l !== ''
          );

          return lines.map((line, j) => {
            let lineClass = 'context';
            let prefix = ' ';
            let lineNumOld = '';
            let lineNumNew = '';

            if (change.added) {
              lineClass = 'added';
              prefix = '+';
              lineNumNew = String(newLine++);
            } else if (change.removed) {
              lineClass = 'removed';
              prefix = '-';
              lineNumOld = String(oldLine++);
            } else {
              lineNumOld = String(oldLine++);
              lineNumNew = String(newLine++);
            }

            return (
              <div key={`${i}-${j}`} className={`diff-line ${lineClass}`}>
                <span className="diff-line-number" style={{ width: 36 }}>{lineNumOld}</span>
                <span className="diff-line-number" style={{ width: 36 }}>{lineNumNew}</span>
                <span className="diff-line-prefix">{prefix}</span>
                <span className="diff-line-content">{line}</span>
              </div>
            );
          });
        })}
      </div>
    </div>
  );
}
