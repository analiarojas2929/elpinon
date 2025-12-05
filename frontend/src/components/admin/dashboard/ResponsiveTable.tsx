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
  Card,
  Avatar,
  Chip,
  alpha,
} from '@mui/material';
import { styled, keyframes } from '@mui/material/styles';
import { ExpandMore, ChevronRight } from '@mui/icons-material';

// Animaciones
const slideIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const pulse = keyframes`
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.02);
  }
`;

// Styled Components
const StyledTableContainer = styled(TableContainer)({
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
});

const MobileCard = styled(Card)(({ theme }) => ({
  background: 'linear-gradient(145deg, #ffffff 0%, #f8fffe 50%, #f0f9f0 100%)',
  borderRadius: '16px',
  marginBottom: '16px',
  overflow: 'hidden',
  boxShadow: '0 4px 15px rgba(46, 90, 51, 0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  animation: `${slideIn} 0.3s ease-out`,
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(46, 90, 51, 0.15)',
    borderColor: 'rgba(46, 90, 51, 0.25)',
  },
}));

const CardHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '16px',
  background: 'linear-gradient(135deg, rgba(46, 90, 51, 0.03) 0%, rgba(61, 115, 66, 0.06) 100%)',
  borderBottom: '1px solid rgba(46, 90, 51, 0.08)',
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '&:hover': {
    background: 'linear-gradient(135deg, rgba(46, 90, 51, 0.06) 0%, rgba(61, 115, 66, 0.1) 100%)',
  },
}));

const ExpandIcon = styled(Box)<{ expanded: boolean }>(({ expanded }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '32px',
  height: '32px',
  borderRadius: '50%',
  background: expanded 
    ? 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)' 
    : 'rgba(46, 90, 51, 0.1)',
  color: expanded ? '#fff' : '#2e5a33',
  transition: 'all 0.3s ease',
  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
  boxShadow: expanded ? '0 2px 8px rgba(46, 90, 51, 0.3)' : 'none',
}));

const CardContent = styled(Box)<{ expanded: boolean }>(({ expanded }) => ({
  maxHeight: expanded ? '1000px' : '0',
  opacity: expanded ? 1 : 0,
  overflow: 'hidden',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  padding: expanded ? '16px' : '0 16px',
  background: '#fff',
}));

const DetailItem = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '12px 16px',
  margin: '8px 0',
  borderRadius: '12px',
  background: 'linear-gradient(135deg, #f8fffe 0%, #f0f9f0 100%)',
  border: '1px solid rgba(46, 90, 51, 0.06)',
  transition: 'all 0.2s ease',
  '&:hover': {
    background: 'linear-gradient(135deg, #f0f9f0 0%, #e8f5e8 100%)',
    borderColor: 'rgba(46, 90, 51, 0.12)',
  },
}));

const DetailLabel = styled(Typography)({
  color: '#5a5a5a',
  fontSize: '0.8rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  '&::before': {
    content: '""',
    width: '4px',
    height: '4px',
    borderRadius: '50%',
    backgroundColor: '#2e5a33',
  },
});

const DetailValue = styled(Box)({
  flex: 1,
  textAlign: 'right',
  fontWeight: 500,
  color: '#333',
});

const ActionsContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  gap: '12px',
  padding: '16px',
  marginTop: '8px',
  borderTop: '1px solid rgba(46, 90, 51, 0.1)',
  background: 'linear-gradient(135deg, rgba(46, 90, 51, 0.02) 0%, rgba(61, 115, 66, 0.04) 100%)',
  borderRadius: '0 0 12px 12px',
  flexWrap: 'wrap',
  '& .MuiButton-root, & .MuiIconButton-root': {
    minWidth: 'auto',
    transition: 'all 0.2s ease',
    '&:hover': {
      transform: 'scale(1.05)',
    },
  },
}));

const EmptyState = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '48px 24px',
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '2px dashed rgba(46, 90, 51, 0.2)',
  textAlign: 'center',
}));

const HeaderInfo = styled(Box)({
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
});

export interface ColumnConfig<T> {
  id: string;
  label: string;
  icon?: React.ReactNode;      // Icono para mostrar en móvil
  hideOnMobile?: boolean;
  isPrimary?: boolean;          // Mostrar en el header del acordeón
  isSecondary?: boolean;        // Mostrar como subtítulo en el header
  showInHeader?: boolean;       // Mostrar también en header móvil
  render: (item: T) => React.ReactNode;
  renderMobile?: (item: T) => React.ReactNode; // Render alternativo para móvil
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: ColumnConfig<T>[];
  keyExtractor: (item: T) => string | number;
  mobileHeaderRender?: (item: T) => React.ReactNode;
  mobileAvatarRender?: (item: T) => React.ReactNode;  // Avatar para header móvil
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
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
  mobileAvatarRender,
  emptyMessage = 'No hay datos disponibles',
  emptyIcon,
  actionsColumn,
}: ResponsiveTableProps<T>) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [expandedId, setExpandedId] = useState<string | number | null>(null);

  const toggleExpanded = (id: string | number) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (data.length === 0) {
    return (
      <EmptyState>
        {emptyIcon && (
          <Box 
            sx={{ 
              mb: 2, 
              color: 'rgba(46, 90, 51, 0.4)',
              '& svg': { fontSize: 64 }
            }}
          >
            {emptyIcon}
          </Box>
        )}
        <Typography 
          color="text.secondary" 
          variant="h6"
          sx={{ fontWeight: 500, color: 'rgba(46, 90, 51, 0.6)' }}
        >
          {emptyMessage}
        </Typography>
        <Typography 
          color="text.secondary" 
          variant="body2"
          sx={{ mt: 1, opacity: 0.7 }}
        >
          Los elementos aparecerán aquí cuando estén disponibles
        </Typography>
      </EmptyState>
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

  // Vista móvil - Tarjetas con acordeón
  return (
    <Box>
      {data.map((item, index) => {
        const itemKey = keyExtractor(item);
        const isExpanded = expandedId === itemKey;
        const primaryColumn = columns.find(col => col.isPrimary);
        const secondaryColumn = columns.find(col => col.isSecondary);
        const headerColumns = columns.filter(col => col.showInHeader && !col.isPrimary && !col.isSecondary);
        const detailColumns = columns.filter(col => !col.isPrimary && !col.isSecondary && !col.showInHeader);

        return (
          <MobileCard 
            key={itemKey}
            sx={{ animationDelay: `${index * 0.05}s` }}
          >
            <CardHeader onClick={() => toggleExpanded(itemKey)}>
              <HeaderInfo>
                {mobileAvatarRender && mobileAvatarRender(item)}
                
                <Box flex={1}>
                  {mobileHeaderRender ? (
                    mobileHeaderRender(item)
                  ) : (
                    <>
                      {primaryColumn && (
                        <Typography 
                          variant="subtitle1" 
                          fontWeight={600}
                          color="#2e5a33"
                          sx={{ mb: 0.5 }}
                        >
                          {primaryColumn.renderMobile 
                            ? primaryColumn.renderMobile(item)
                            : primaryColumn.render(item)
                          }
                        </Typography>
                      )}
                      {secondaryColumn && (
                        <Typography variant="body2" color="text.secondary">
                          {secondaryColumn.renderMobile 
                            ? secondaryColumn.renderMobile(item)
                            : secondaryColumn.render(item)
                          }
                        </Typography>
                      )}
                      {headerColumns.length > 0 && (
                        <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                          {headerColumns.map(col => (
                            <Box key={col.id}>
                              {col.renderMobile ? col.renderMobile(item) : col.render(item)}
                            </Box>
                          ))}
                        </Box>
                      )}
                    </>
                  )}
                </Box>
              </HeaderInfo>
              
              <ExpandIcon expanded={isExpanded}>
                <ExpandMore fontSize="small" />
              </ExpandIcon>
            </CardHeader>
            
            <CardContent expanded={isExpanded}>
              {detailColumns.map((column) => (
                <DetailItem key={column.id}>
                  <DetailLabel>
                    {column.icon}
                    {column.label}
                  </DetailLabel>
                  <DetailValue>
                    {column.renderMobile 
                      ? column.renderMobile(item)
                      : column.render(item)
                    }
                  </DetailValue>
                </DetailItem>
              ))}

              {actionsColumn && (
                <ActionsContainer>
                  {actionsColumn.render(item)}
                </ActionsContainer>
              )}
            </CardContent>
          </MobileCard>
        );
      })}
    </Box>
  );
}

export default ResponsiveTable;
