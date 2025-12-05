// ResponsiveTable.tsx - Componente de tabla responsiva con acordeón para móvil
import React, { useState } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  useMediaQuery,
  useTheme,
  Divider,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { ExpandMore } from '@mui/icons-material';

// Styled Components
const StyledTableContainer = styled(TableContainer)({
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
});

const StyledAccordion = styled(Accordion)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  border: '1px solid #e8f5e8',
  borderRadius: '12px !important',
  marginBottom: '12px',
  boxShadow: '0 2px 10px rgba(46, 90, 51, 0.08)',
  '&:before': {
    display: 'none',
  },
  '&.Mui-expanded': {
    margin: '0 0 12px 0',
    borderColor: '#2e5a33',
    boxShadow: '0 4px 20px rgba(46, 90, 51, 0.15)',
  },
});

const AccordionHeader = styled(AccordionSummary)({
  minHeight: '72px',
  padding: '8px 16px',
  '&.Mui-expanded': {
    minHeight: '72px',
    backgroundColor: 'rgba(46, 90, 51, 0.03)',
  },
  '& .MuiAccordionSummary-content': {
    margin: '12px 0',
    '&.Mui-expanded': {
      margin: '12px 0',
    },
  },
});

const AccordionBody = styled(AccordionDetails)({
  padding: '0 16px 16px 16px',
  backgroundColor: 'rgba(248, 255, 254, 0.5)',
});

const DetailRow = styled(Box)({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  padding: '10px 0',
  borderBottom: '1px solid rgba(46, 90, 51, 0.08)',
  '&:last-child': {
    borderBottom: 'none',
  },
});

const DetailLabel = styled(Typography)({
  color: '#666',
  fontSize: '0.85rem',
  fontWeight: 500,
  minWidth: '120px',
});

const DetailValue = styled(Box)({
  flex: 1,
  textAlign: 'right',
});

export interface ColumnConfig<T> {
  id: string;
  label: string;
  hideOnMobile?: boolean;
  isPrimary?: boolean;        // Mostrar en el header del acordeón
  isSecondary?: boolean;      // Mostrar como subtítulo en el header
  render: (item: T) => React.ReactNode;
  renderMobile?: (item: T) => React.ReactNode; // Render alternativo para móvil
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: ColumnConfig<T>[];
  keyExtractor: (item: T) => string | number;
  mobileHeaderRender?: (item: T) => React.ReactNode;
  emptyMessage?: string;
  actionsColumn?: {
    label: string;
    render: (item: T) => React.ReactNode;
  };
}

function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  mobileHeaderRender,
  emptyMessage = 'No hay datos disponibles',
  actionsColumn,
}: ResponsiveTableProps<T>) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [expandedId, setExpandedId] = useState<string | number | null>(null);

  const handleAccordionChange = (id: string | number) => (
    _event: React.SyntheticEvent,
    isExpanded: boolean
  ) => {
    setExpandedId(isExpanded ? id : null);
  };

  if (data.length === 0) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        py={6}
        sx={{
          background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
          borderRadius: '16px',
          border: '1px solid #e8f5e8',
        }}
      >
        <Typography color="text.secondary" variant="h6">
          {emptyMessage}
        </Typography>
      </Box>
    );
  }

  // Vista de escritorio - Tabla tradicional
  if (!isMobile) {
    return (
      <StyledTableContainer>
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell 
                  key={column.id}
                  sx={{ 
                    fontWeight: 600, 
                    color: '#2e5a33',
                    backgroundColor: 'rgba(46, 90, 51, 0.03)',
                    borderBottom: '2px solid #e8f5e8',
                  }}
                >
                  {column.label}
                </TableCell>
              ))}
              {actionsColumn && (
                <TableCell 
                  sx={{ 
                    fontWeight: 600, 
                    color: '#2e5a33',
                    backgroundColor: 'rgba(46, 90, 51, 0.03)',
                    borderBottom: '2px solid #e8f5e8',
                  }}
                >
                  {actionsColumn.label}
                </TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((item) => (
              <TableRow 
                key={keyExtractor(item)}
                hover
                sx={{
                  '&:hover': {
                    backgroundColor: 'rgba(46, 90, 51, 0.03)',
                  },
                }}
              >
                {columns.map((column) => (
                  <TableCell key={column.id}>
                    {column.render(item)}
                  </TableCell>
                ))}
                {actionsColumn && (
                  <TableCell>
                    {actionsColumn.render(item)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </StyledTableContainer>
    );
  }

  // Vista móvil - Acordeón
  return (
    <Box>
      {data.map((item) => {
        const itemKey = keyExtractor(item);
        const primaryColumn = columns.find(col => col.isPrimary);
        const secondaryColumn = columns.find(col => col.isSecondary);
        const detailColumns = columns.filter(col => !col.isPrimary && !col.isSecondary);

        return (
          <StyledAccordion
            key={itemKey}
            expanded={expandedId === itemKey}
            onChange={handleAccordionChange(itemKey)}
          >
            <AccordionHeader expandIcon={<ExpandMore sx={{ color: '#2e5a33' }} />}>
              {mobileHeaderRender ? (
                mobileHeaderRender(item)
              ) : (
                <Box flex={1}>
                  {primaryColumn && (
                    <Box mb={0.5}>
                      {primaryColumn.renderMobile 
                        ? primaryColumn.renderMobile(item)
                        : primaryColumn.render(item)
                      }
                    </Box>
                  )}
                  {secondaryColumn && (
                    <Typography variant="body2" color="text.secondary">
                      {secondaryColumn.renderMobile 
                        ? secondaryColumn.renderMobile(item)
                        : secondaryColumn.render(item)
                      }
                    </Typography>
                  )}
                </Box>
              )}
            </AccordionHeader>
            <AccordionBody>
              <Divider sx={{ mb: 2, borderColor: 'rgba(46, 90, 51, 0.15)' }} />
              
              {detailColumns.map((column) => (
                <DetailRow key={column.id}>
                  <DetailLabel>{column.label}</DetailLabel>
                  <DetailValue>
                    {column.renderMobile 
                      ? column.renderMobile(item)
                      : column.render(item)
                    }
                  </DetailValue>
                </DetailRow>
              ))}

              {actionsColumn && (
                <>
                  <Divider sx={{ my: 2, borderColor: 'rgba(46, 90, 51, 0.15)' }} />
                  <Box 
                    display="flex" 
                    justifyContent="center" 
                    gap={1}
                    sx={{
                      '& .MuiButton-root, & .MuiIconButton-root': {
                        minWidth: 'auto',
                      },
                    }}
                  >
                    {actionsColumn.render(item)}
                  </Box>
                </>
              )}
            </AccordionBody>
          </StyledAccordion>
        );
      })}
    </Box>
  );
}

export default ResponsiveTable;
